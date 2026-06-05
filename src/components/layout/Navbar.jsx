import React from 'react';
import { NavLink } from 'react-router-dom';

export default function Navbar({ isLoggedIn, isAdmin }) {
  return (
    <nav className="header-nav">
      <NavLink
        to="/shop"
        className={({ isActive }) => (isActive ? 'nav-btn active' : 'nav-btn')}
      >
        Shop
      </NavLink>
      <NavLink
        to="/about"
        className={({ isActive }) => (isActive ? 'nav-btn active' : 'nav-btn')}
      >
        About
      </NavLink>
      {isLoggedIn && (
        <NavLink
          to="/profile"
          className={({ isActive }) => (isActive ? 'nav-btn active' : 'nav-btn')}
        >
          Profile
        </NavLink>
      )}
      {isAdmin && (
        <NavLink
          to="/admin"
          className={({ isActive }) => (isActive ? 'nav-btn active' : 'nav-btn')}
        >
          Admin
        </NavLink>
      )}
    </nav>
  );
}
