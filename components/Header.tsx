import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="py-4 px-8 bg-gray-900/50 backdrop-blur-sm border-b border-gray-700 sticky top-0 z-10">
      <h1 className="text-3xl font-bold text-center bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-500">
        AI-Улучшение Изображений
      </h1>
    </header>
  );
};

export default Header;