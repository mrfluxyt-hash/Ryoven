# Supabase Setup Guide for Admin System

You requested to use Supabase for authentication and authorization of the admin team. Follow these steps to set up the system in your Supabase project.

## 1. Create the `admin_roles` Table
Run this SQL in your Supabase SQL Editor to create the table that maps users to their roles, and enable Row Level Security (RLS).

```sql
-- Create a table to store admin roles
CREATE TABLE public.admin_roles (
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role text NOT NULL CHECK (role IN ('super_admin', 'admin')),
    created_at timestamp with time zone DEFAULT now(),
    PRIMARY KEY (user_id)
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;

-- Policy: Admins can read their own role
CREATE POLICY "Users can read their own role"
ON public.admin_roles
FOR SELECT
USING (auth.uid() = user_id);

-- Policy: Super Admins can manage all roles
-- (Note: For this policy to work without recursion, it checks if the current user is a super_admin)
CREATE POLICY "Super admins can manage all roles"
ON public.admin_roles
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.admin_roles
    WHERE user_id = auth.uid() AND role = 'super_admin'
  )
);
```

## 2. Setting yourself as the initial `super_admin`
To make yourself the initial `super_admin`, you need to:
1. Go to **Authentication > Users** in the Supabase Dashboard and invite yourself (or sign up) to create your admin user account.
2. Once your user is created, copy your `User ID` (UUID).
3. Go to the **SQL Editor** and run this query (replace `YOUR-USER-ID` with the actual UUID):

```sql
INSERT INTO public.admin_roles (user_id, role)
VALUES ('YOUR-USER-ID', 'super_admin');
```

## 3. How to add a new admin
Since you are a `super_admin`, you can add new admins:
1. Go to **Authentication > Users** in Supabase and click **Invite User** or **Add User** to create the new operational admin's account.
2. Get their `User ID`.
3. Open the **SQL Editor** or use the **Table Editor** for `admin_roles` to insert their user ID with the role `'admin'`.

## 4. How to disable or revoke an admin's access
To remove an admin's access, you can do either of the following in the Supabase Dashboard:
- **Soft Revoke**: Go to the **Table Editor**, find their record in `admin_roles`, and delete the row (or change their role if you have a disabled role).
- **Hard Revoke (Recommended)**: Go to **Authentication > Users**, find the user, and select **Suspend user** or **Delete user**.

## 5. Configure the Application
Once the Supabase database is ready, ensure you have set the environment variables in your server configuration (Cloud Run or hosting provider) and your local `.env` file:
```env
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

When an admin logs in at `/admin/login`, the system will securely verify their Supabase token on the backend, fetch their role using RLS, and generate a Firebase Custom Token with their role (`super_admin` or `admin`). This enforces security on both the frontend and backend without exposing the admin logic to regular Firebase users!
