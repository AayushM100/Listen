import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LiquidGlass } from './LiquidGlass';

const FAQ_ITEMS = [
  {
    question: 'Does it require Spotify Premium?',
    answer: 'Yes. Spotify\'s Web API playback endpoints (Play, Pause, Next, Previous, and Playlist switching) require an active Spotify Premium account.'
  },
  {
    question: 'How many friends can try my build?',
    answer: 'In Spotify Development Mode, one Client ID supports up to 5 allowlisted users (you + 4 friends). For more friends, they can paste their own free Spotify Client ID inside Listen Settings.'
  },
  {
    question: 'Can I drag the Notch anywhere on my screen?',
    answer: 'Yes—it docks at the top-center by default, or you can drag it to any corner. Pointer movement under 4px counts as a click; movement over 4px drags the window.'
  }
];

export function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleFAQ = (index: number) => {
    setOpenIndex(prev => prev === index ? null : index);
  };

  return (
    <section id="faq" className="max-w-5xl mx-auto px-5 py-14 relative">
      <div className="hidden sm:block absolute -right-4 bottom-10 w-32 h-32 rounded-full pointer-events-none z-0 opacity-70" style={{ background: 'radial-gradient(circle at 35% 35%, #f43f5e, #4c0519 70%, #050507 100%)' }} aria-hidden="true" />

      <motion.h2 className="text-2xl font-semibold tracking-tight text-white mb-6" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        Common Questions
      </motion.h2>

      <div className="flex flex-col gap-3">
        {FAQ_ITEMS.map((item, index) => (
          <motion.div
            key={index}
            className="liquid-glass rounded-2xl p-5 cursor-pointer faq-item"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 + index * 0.1 }}
            onClick={() => toggleFAQ(index)}
          >
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-white">{item.question}</span>
              <motion.span
                className="text-zinc-400 text-lg faq-plus"
                animate={{ rotate: openIndex === index ? 45 : 0 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                +
              </motion.span>
            </div>
            <AnimatePresence>
              {openIndex === index && (
                <motion.p
                  className="text-sm text-zinc-400 mt-3 mb-0 leading-relaxed"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                >
                  {item.answer}
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
