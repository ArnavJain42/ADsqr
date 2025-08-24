import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser, fetchUserProfile, setCredentials } from '../store/slices/userSlice';
import { useNavigate } from 'react-router-dom';

const Header = () => {
  const user = useSelector(selectCurrentUser);
  const token = useSelector((state) => state.user.token); // Get token from Redux
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Fetch user profile on initial load or when the token changes
  useEffect(() => {
    if (token && !user) {
      dispatch(fetchUserProfile());
    }
  }, [token, user, dispatch]);


  const handleClick = () => {
    navigate('/profile');
  };

  return (
    <header className="bg-white shadow-sm py-3 px-4 fixed top-0 w-full z-10">
      <div className="flex justify-between items-center">
        {/* Left side - Logo */}
        <div className="flex items-center space-x-2">
          <img src="/logo512.svg" alt="Logo" className="h-10" />
          <span
            onClick={() => navigate("/home")}
            className="text-md font-semibold text-gray-800 cursor-pointer"
          >
            AdSquare
          </span>
        </div>

        {/* Center - Desktop Navigation (hidden on mobile) */}
        <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center space-x-6">
          <button
            onClick={() => navigate("/home")}
            className="text-gray-700 hover:text-indigo-600 font-medium"
          >
            Home
          </button>
          <button
            onClick={() => navigate("/search")}
            className="text-gray-700 hover:text-indigo-600 font-medium"
          >
            Search
          </button>
          {/* <button 
            onClick={() => navigate("/create")}
            className="text-gray-700 hover:text-indigo-600 font-medium"
          >
            Create
          </button> */}
          <button 
            onClick={() => navigate("/campaign")}
            className="text-gray-700 hover:text-indigo-600 font-medium"
          >
            Campaign
          </button>
        </div>

        {/* Right side - Profile */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleClick}
            className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center"
          >
            {/* If user is available, display the first letter of the user's name */}
            <div className="w-full h-full rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold text-xl">
              {user?.name?.charAt(0) || 'U'}
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;