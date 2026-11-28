import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../contexts/ThemeContext';
import GlowCard from './GlowCard';

interface EducationItem {
  school: string;
  degree: string;
  dates: string;
  logo: string;
  glow: [string, string];
  inProgress?: boolean;
}

const education: EducationItem[] = [
  {
    school: 'Georgia Institute of Technology',
    degree: 'Master of Science, Computer Science',
    dates: '2026 - Present',
    logo: '/education/georgia-tech-logo.webp',
    glow: ['#EAAA00', '#B3A369'],
    inProgress: true,
  },
  {
    school: 'University of Florida',
    degree: 'Bachelor of Science, Computer Science',
    dates: '2022 - 2026',
    logo: '/education/UF-Logo.png',
    glow: ['#FA4616', '#2F5BEA'],
  },
];

function EducationSection(): React.JSX.Element {
  const { isDarkMode } = useTheme();

  return (
    <div
      className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14"
      style={{
        fontFamily:
          '"Red Hat Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      }}
    >
      <div className="mb-10 text-center md:text-left">
        <h2 className={`text-3xl sm:text-4xl md:text-5xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
          Education
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {education.map((item, index) => (
          <motion.div
            key={item.school}
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.55, delay: index * 0.08, ease: 'easeOut' }}
          >
            <GlowCard
              colors={item.glow}
              className={`h-full rounded-2xl border p-4 sm:p-5 backdrop-blur-sm hover:scale-[1.01] ${
                isDarkMode ? 'bg-white/5 border-white/10' : 'bg-black/[0.03] border-black/10'
              }`}
            >
              <div className="flex items-center gap-4 sm:gap-5">
                <motion.div
                  initial={{ opacity: 0, scale: 0.4, rotate: -12 }}
                  whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
                  viewport={{ once: true, amount: 0.6 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.15 + index * 0.08 }}
                  className={`w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-xl overflow-hidden border ${
                    isDarkMode ? 'border-white/10 bg-white/10' : 'border-black/10 bg-white'
                  }`}
                >
                  <img
                    src={item.logo}
                    alt={`${item.school} logo`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                </motion.div>

                <motion.div
                  className="min-w-0"
                  initial={{ opacity: 0, x: -14 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.6 }}
                  transition={{ duration: 0.45, ease: 'easeOut', delay: 0.3 + index * 0.08 }}
                >
                  <h3 className={`font-semibold text-lg sm:text-xl ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                    {item.school}
                  </h3>
                  <p className={`mt-0.5 text-sm sm:text-base ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                    {item.degree}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className={`text-sm sm:text-base ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      {item.dates}
                    </span>
                    {item.inProgress && (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          isDarkMode
                            ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                            : 'border-emerald-600/30 bg-emerald-500/10 text-emerald-700'
                        }`}
                      >
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                        </span>
                        In progress
                      </span>
                    )}
                  </div>
                </motion.div>
              </div>
            </GlowCard>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export default EducationSection;
