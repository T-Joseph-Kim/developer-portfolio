import React from 'react';
import { ExternalLink, Github } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTheme } from '../contexts/ThemeContext';

interface Project {
  name: string;
  description: string;
  imageUrl?: string;
  githubUrl: string;
  websiteUrl?: string;
  tech: string[];
}

const projects: Project[] = [
  {
    name: 'MLTrace',
    description:
      'Automated landmark placement, model training, and morphometric inference for biological image datasets. Built at the BioVision Lab, Florida Museum of Natural History.',
    imageUrl: '/projects/mltrace-project.webp',
    githubUrl: 'https://github.com/ThomasOli/BioVision',
    tech: ['Electron', 'React', 'TypeScript', 'Python', 'PyTorch', 'YOLO', 'dlib'],
  },
  {
    name: 'Developer Portfolio',
    description: 'Interactive portfolio website with custom motion, dynamic sections, and polished responsive UI.',
    imageUrl: '/projects/portfolio-project.webp',
    githubUrl: 'https://github.com/T-Joseph-Kim/developer-portfolio',
    websiteUrl: 'https://tjosephkim.vercel.app/',
    tech: ['React', 'TypeScript', 'Tailwind', 'Express', 'Vercel', 'Upstash Database'],
  },
  {
    name: 'UF SASE Website',
    description:
      'Led front-end development for the official website of the UF Society of Asian Scientists and Engineers, from Figma designs to responsive, production-ready pages.',
    imageUrl: '/projects/ufsase-project.webp',
    githubUrl: 'https://github.com/UF-SASE-Web-Team/UF-SASE-Website',
    websiteUrl: 'https://ufsase.com/',
    tech: ['TypeScript', 'React', 'Tailwind CSS', 'Figma', 'Vercel'],
  },
  {
    name: 'WAD Filesystem',
    description: 'Linux terminal-based filesystem project with custom parsing, indexing, and command-line access behavior.',
    imageUrl: '/projects/wad-project.webp',
    githubUrl: 'https://github.com/T-Joseph-Kim/WADFilesystem',
    tech: ['Linux', 'C++', 'File Systems'],
  },
  {
    name: 'TheraTalk',
    description: 'Therapy chatbot focused on supportive conversation flows and accessible user experience.',
    imageUrl: '/projects/theratalk-project.webp',
    githubUrl: 'https://github.com/T-Joseph-Kim/SASEHackathon-TheraTalk',
    tech: ['Python', 'Flask', 'HTML'],
  },
  {
    name: 'BumbleBot Robocode',
    description: 'Autonomous Robocode bot with strategic movement, targeting logic, and iterative performance tuning.',
    imageUrl: '/projects/bumblebot-project.webp',
    githubUrl: 'https://github.com/T-Joseph-Kim/RoboCodeBumbleBot',
    tech: ['C#', 'Robocode Framework', 'Finite State Machine'],
  },
  {
    name: 'A* Search Algorithm',
    description: 'Pathfinding implementation using A* with heuristic tuning and visualized shortest-path behavior.',
    imageUrl: '/projects/astarsearch-project.webp',
    githubUrl: 'https://github.com/T-Joseph-Kim/PathSearchAStarAlgo',
    tech: ['C++', 'A* Search', 'Graph Search'],
  },
  {
    name: 'Minesweeper Clone SFML',
    description: 'Desktop Minesweeper clone built with SFML, including game logic, rendering, and input systems.',
    imageUrl: '/projects/minesweeper-project.webp',
    githubUrl: 'https://github.com/T-Joseph-Kim/Minesweeper-Clone-SFML',
    tech: ['C++', 'SFML', 'Game Development'],
  },
];

function ProjectsSection(): React.JSX.Element {
  const { isDarkMode } = useTheme();

  return (
    <div
      className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14"
      style={{
        fontFamily:
          '"Red Hat Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      }}
    >
      <div className="mb-12 text-center md:text-left">
        <h2 className={`text-3xl sm:text-4xl md:text-5xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
          Projects
        </h2>
        <p className={`mt-3 text-base sm:text-lg ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
          Projects I've enjoyed building!
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {projects.map((project, index) => (
          <motion.div
            key={project.name}
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.55, delay: index * 0.08, ease: 'easeOut' }}
            className={`group relative overflow-hidden rounded-2xl border transition-all duration-300 ${
              isDarkMode
                ? 'bg-white/[0.04] border-white/10 hover:border-white/25'
                : 'bg-black/[0.03] border-black/10 hover:border-black/20'
            } hover:-translate-y-1`}
          >
            {/* Whole card opens GitHub; the "Live site" button sits above this link. */}
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${project.name} on GitHub`}
              className="absolute inset-0 z-[1] rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
            />
            <div className="relative aspect-[16/10] overflow-hidden">
              {project.imageUrl ? (
                <img
                  src={project.imageUrl}
                  alt={`${project.name} preview`}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div
                  className={`flex h-full w-full items-center justify-center text-3xl font-bold tracking-tight transition-transform duration-500 group-hover:scale-105 ${
                    isDarkMode
                      ? 'bg-gradient-to-br from-emerald-900/60 via-sky-900/50 to-indigo-900/60 text-white/80'
                      : 'bg-gradient-to-br from-emerald-100 via-sky-100 to-indigo-100 text-gray-800/80'
                  }`}
                >
                  {project.name}
                </div>
              )}
              <div
                className={`absolute inset-0 ${
                  isDarkMode
                    ? 'bg-gradient-to-t from-black/70 via-black/20 to-transparent'
                    : 'bg-gradient-to-t from-white/70 via-white/20 to-transparent'
                }`}
              />
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <h3 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{project.name}</h3>
                <div className={`flex shrink-0 items-center gap-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  {project.websiteUrl && (
                    <a
                      href={project.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`relative z-[2] inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                        isDarkMode
                          ? 'border-sky-300/40 text-sky-300 hover:bg-sky-300/10'
                          : 'border-blue-600/30 text-blue-700 hover:bg-blue-600/10'
                      }`}
                    >
                      Live site <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <Github className="h-4 w-4" aria-hidden />
                  {!project.websiteUrl && (
                    <ExternalLink className="h-4 w-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100" aria-hidden />
                  )}
                </div>
              </div>

              <p className={`mt-3 text-sm sm:text-base leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                {project.description}
              </p>

              {project.tech.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {project.tech.map((item) => (
                    <span
                      key={`${project.name}-${item}`}
                      className={`rounded-full px-3 py-1 text-xs sm:text-sm ${
                        isDarkMode ? 'bg-white/10 text-gray-200' : 'bg-black/10 text-gray-700'
                      }`}
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export default ProjectsSection;
