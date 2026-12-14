import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { WorkspaceSimulator } from './components/WorkspaceSimulator';
import { BentoGrid } from './components/BentoGrid';
import { QuickStart } from './components/QuickStart';
import { FAQ } from './components/FAQ';
import { Footer } from './components/Footer';
import { DownloadModal } from './components/DownloadModal';
import { FilmGrain } from './components/FilmGrain';
import { AmbientOrbs } from './components/AmbientOrbs';

function App() {
  const [selectedOS, setSelectedOS] = useState<'win' | 'mac'>('win');
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [downloadLabel, setDownloadLabel] = useState('Download for Windows (v1.0)');
  const [modalTitle, setModalTitle] = useState('Listen for Windows (.exe)');

  const handleOSChange = useCallback((os: 'win' | 'mac') => {
    setSelectedOS(os);
    if (os === 'win') {
      setDownloadLabel('Download for Windows (v1.0)');
      setModalTitle('Listen for Windows (.exe)');
    } else {
      setDownloadLabel('Download for macOS (v1.0)');
      setModalTitle('Listen for macOS (.dmg)');
    }
  }, []);

  const openDownloadModal = useCallback(() => {
    setShowDownloadModal(true);
  }, []);

  const closeDownloadModal = useCallback(() => {
    setShowDownloadModal(false);
  }, []);

  return (
    <>
      {/* Film Grain Overlay */}
      <FilmGrain />

      {/* Ambient Orbs */}
      <AmbientOrbs />

      {/* Main Content */}
      <div className="relative z-10">
        <Navbar
          selectedOS={selectedOS}
          onOSChange={handleOSChange}
          downloadLabel={downloadLabel}
          onDownloadClick={openDownloadModal}
        />

        <main>
          <Hero
            selectedOS={selectedOS}
            onOSChange={handleOSChange}
            downloadLabel={downloadLabel}
            onDownloadClick={openDownloadModal}
          />

          <WorkspaceSimulator />

          <BentoGrid />

          <QuickStart />

          <FAQ />
        </main>

        <Footer onDownloadClick={openDownloadModal} />
      </div>

      {/* Download Modal */}
      <DownloadModal
        isOpen={showDownloadModal}
        onClose={closeDownloadModal}
        title={modalTitle}
        os={selectedOS}
      />
    </>
  );
}

export default App;
