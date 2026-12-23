import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Work } from '../../types';
import { WorkCard } from '../../components/WorkCard';

export default function AllWork() {
  const [works, setWorks] = useState<Work[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'work'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Work[];
      setWorks(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'work');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="flex-grow py-2 relative transition-colors">
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="mb-12">
          <h1 className="text-4xl sm:text-5xl font-black mb-2 tracking-tighter uppercase text-theme-main">All Published Work</h1>
          <p className="text-theme-muted font-medium">Manage all work listings.</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="animate-pulse bg-theme-surface border border-theme rounded-3xl h-[400px] w-full transition-colors"></div>
            ))}
          </div>
        ) : works.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {works.map(work => (
              <WorkCard key={work.id} work={work} adminView={true} />
            ))}
          </div>
        ) : (
          <div className="text-center py-32 bg-theme-surface rounded-3xl border border-theme shadow-2xl relative overflow-hidden transition-colors">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 blur-[100px] rounded-full pointer-events-none"></div>
            <h3 className="text-2xl font-black mb-2 tracking-tighter uppercase relative z-10 text-theme-main">No Work Published Yet</h3>
            <p className="text-theme-muted font-medium relative z-10">Use the Command Center to publish new piece-work.</p>
          </div>
        )}
      </div>
    </div>
  );
}
