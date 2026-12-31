import React from 'react'
import { useNavigate } from 'react-router-dom';

const Hero = () => {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col items-center justify-center w-full md:pt-36 pt-20 px-7 md:px-0 space-y-7 text-center bg-gradient-to-b from-cyan-100/70">
      <h1 className="text-4xl font-bold text-cyan-600">Watch lectures on Droosak</h1>
      <p className="mt-4 text-lg text-gray-700">
        Find your educator and use your access code to watch a lecture.
      </p>
      <button
      onClick={() => navigate("/educators")}
      className="mt-8 px-6 py-3 bg-blue-600 text-white rounded-full">
        Browse educators
      </button>
    </div>
  );
};
export default Hero;