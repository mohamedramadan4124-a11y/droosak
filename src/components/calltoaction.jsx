import React from 'react'
import { useNavigate } from "react-router-dom";

const CallToAction = () => {

  const navigate = useNavigate();

  return(
    <div className="bg-cyan-700 text-white py-16 px-6 text-center rounded-2xl shadow-lg my-12 max-w-5xl mx-auto">
      <h2 className="text-3xl font-bold mb-4">Start Learning Today</h2>
      <p className="mb-6 text-lg">
        Explore a variety of subjects and courses tailored for you.
      </p>
      <button
        onClick={() => navigate("/educators")}
        className="px-6 py-3 bg-white text-blue-600 font-semibold rounded-full hover:bg-gray-100 transition"
      >
        Meet Our Educators
      </button>
    </div>
  );
}

export default CallToAction
