import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  UserCircle,
  Menu,
  ShoppingBasket,
  LogOut,
  X,
  SearchX,
  Home,
} from "lucide-react";
import "./Navbar.css";
import LoginModal from "./LoginModal";
import RegisterModal from "./RegisterModal";
import { useCart } from "../Context/CartContext";

function Navbar() {
  const [showLogin, setShowLogin] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [user, setUser] = useState(null);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [allPosters, setAllPosters] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const { getCartItemsCount } = useCart();
  const cartCount = getCartItemsCount();

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      const isScrolled = window.scrollY > 10;
      setScrolled(isScrolled);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Check if user is logged in on component mount
  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (userData) {
      setUser(JSON.parse(userData));
    }
  }, []);

  // Fetch all posters when search modal opens
  useEffect(() => {
    if (showSearchModal) {
      fetchAllPosters();
    }
  }, [showSearchModal]);

  // Fetch categories when sidebar opens
  useEffect(() => {
    if (showSidebar) {
      fetchCategories();
    }
  }, [showSidebar]);

  // Add debounce for search
  useEffect(() => {
    if (!showSearchModal) return;

    const delayDebounceFn = setTimeout(() => {
      if (searchQuery.trim() !== "") {
        handleSearch(searchQuery);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, showSearchModal]);

  // Handle keyboard events
  useEffect(() => {
    const handleKeyboard = (event) => {
      if (event.key === "Escape") {
        if (showSearchModal) {
          closeSearchModal();
        } else if (showSidebar) {
          closeSidebar();
        }
      } else if (
        event.key === "Enter" &&
        showSearchModal &&
        searchResults.length > 0
      ) {
        handlePosterClick(searchResults[0]);
      }
    };

    document.addEventListener("keydown", handleKeyboard);
    return () => document.removeEventListener("keydown", handleKeyboard);
  }, [showSearchModal, showSidebar, searchResults]);

  const fetchAllPosters = async () => {
    setLoading(true);
    try {
      console.log("🔄 Fetching all posters...");
      const response = await fetch("http://192.168.0.100:3000/api/posters");

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setAllPosters(data);
      console.log(`✅ Fetched ${data.length} posters`);
    } catch (err) {
      console.error("❌ Failed to fetch posters:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      console.log("🔄 Fetching categories...");
      const response = await fetch("http://192.168.0.100:3000/api/categories");

      if (response.ok) {
        const data = await response.json();
        setCategories(data);
        console.log(`✅ Fetched ${data.length} categories`);
      } else {
        console.error("❌ Failed to fetch categories:", response.status);
      }
    } catch (err) {
      console.error("❌ Failed to fetch categories:", err);
    }
  };

  const handleSearch = async (query) => {
    setSearchQuery(query);

    if (query.trim() === "") {
      setSearchResults([]);
      return;
    }

    try {
      setLoading(true);
      console.log(`🔍 Searching for: "${query}"`);

      const response = await fetch(
        `http://192.168.0.100:3000/api/posters/search/${encodeURIComponent(query)}`
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      console.log("✅ Search response:", data);

      // Handle different response formats
      let results = [];
      if (data.success && Array.isArray(data.results)) {
        results = data.results;
      } else if (Array.isArray(data)) {
        results = data;
      } else if (data.results && Array.isArray(data.results)) {
        results = data.results;
      }

      console.log(`✅ Found ${results.length} search results`);
      setSearchResults(results);

    } catch (err) {
      console.error("❌ Search API error:", err);

      // Fallback to local search
      console.log("🔄 Falling back to local search...");
      const q = query.toLowerCase();
      const matches = allPosters.filter((poster) => {
        return (
          poster.title?.toLowerCase().includes(q) ||
          poster.description?.toLowerCase().includes(q) ||
          poster.category_name?.toLowerCase().includes(q) ||
          poster.price?.toString().includes(query)
        );
      });

      console.log(`🔍 Local search found ${matches.length} results`);
      setSearchResults(matches);
    } finally {
      setLoading(false);
    }
  };

  const handleSuccessfulLogin = (userData) => {
    setUser(userData);
  };

  const openSearchModal = () => {
    setShowSearchModal(true);
    setSearchQuery("");
    setSearchResults([]);
    console.log("🔍 Search modal opened");
  };

  const closeSearchModal = () => {
    setShowSearchModal(false);
    setSearchQuery("");
    setSearchResults([]);
    console.log("🔍 Search modal closed");
  };

  const openSidebar = () => {
    setShowSidebar(true);
  };

  const closeSidebar = () => {
    setShowSidebar(false);
  };

  const handlePosterClick = (poster) => {
    console.log(`🎯 Clicked poster: ${poster.title} (ID: ${poster.id})`);
    closeSearchModal();
    navigate(`/poster/${poster.id}`);
  };

  const handleCategoryClick = (categoryId) => {
    closeSidebar();
    navigate(`/category/${categoryId}`);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setShowSidebar(false);
    console.log("👋 User logged out");
    window.location.href = "/";
  };

  const handleBackdropClick = (event) => {
    if (event.target.classList.contains("search-modal")) {
      closeSearchModal();
    }
  };

  const handleSidebarBackdropClick = (event) => {
    if (event.target.classList.contains("sidebar-backdrop")) {
      closeSidebar();
    }
  };

  return (
    <>
      <div className={`navbar-container ${scrolled ? "scrolled" : ""}`}>
        <div className="container">
          <header className="d-flex flex-wrap justify-content-center py-3 border-bottom">
            <Link
              to="/"
              className="d-flex align-items-center mb-3 mb-md-0 me-md-auto link-body-emphasis text-decoration-none"
            >
              <span className="fs-4 text">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="lucide lucide-frame"
                  aria-hidden="true"
                >
                  <line x1="22" x2="2" y1="6" y2="6"></line>
                  <line x1="22" x2="2" y1="18" y2="18"></line>
                  <line x1="6" x2="6" y1="2" y2="22"></line>
                  <line x1="18" x2="18" y1="2" y2="22"></line>
                </svg>
                FLXR <span className="studios rounded">studios</span>
              </span>
            </Link>

            <ul className="nav nav-pills align-items-center">
              {/* Search Button */}
              <li className="nav-item">
                <button
                  className="nav-link btn"
                  onClick={openSearchModal}
                  title="Search posters"
                >
                  <Search className="icon" />
                </button>
              </li>

              {/* User Icon */}
              <li className="nav-item dropdown">
                {user ? (
                  <>
                    <button
                      className="nav-link btn dropdown-toggle"
                      data-bs-toggle="dropdown"
                      aria-expanded="false"
                      title="User menu"
                    >
                      <UserCircle className="icon" />
                    </button>
                    <ul className="dropdown-menu">
                      <li>
                        <span className="dropdown-item-text">
                          Hello, {user.username}
                        </span>
                      </li>
                      <li>
                        <hr className="dropdown-divider" />
                      </li>
                      {user.role === "admin" && (
                        <li>
                          <Link to="/admin" className="dropdown-item">
                            Admin Dashboard
                          </Link>
                        </li>
                      )}
                      <li>
                        <Link to="/orders" className="dropdown-item">
                          My Orders
                        </Link>
                      </li>
                      <li>
                        <button
                          className="dropdown-item text-danger"
                          onClick={handleLogout}
                        >
                          <LogOut size={16} className="me-2" />
                          Logout
                        </button>
                      </li>
                    </ul>
                  </>
                ) : (
                  <button
                    className="nav-link btn"
                    onClick={() => setShowLogin(true)}
                    title="Login"
                  >
                    <UserCircle className="icon" />
                  </button>
                )}
              </li>

              {/* Cart Icon with Badge */}
              <li className="nav-item">
                <Link
                  to="/cart"
                  className="nav-link cart-icon-container"
                  title="Shopping cart"
                >
                  <ShoppingBasket className="icon" />
                  {cartCount > 0 && (
                    <span className="cart-badge">
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </Link>
              </li>

              {/* Menu Button */}
              <li className="nav-item">
                <button
                  className="nav-link btn"
                  onClick={openSidebar}
                  title="Menu"
                >
                  <Menu className="icon" />
                </button>
              </li>
            </ul>
          </header>
        </div>
      </div>

      {/* Sidebar */}
      {showSidebar && (
        <>
          <div
            className="sidebar-backdrop"
            onClick={handleSidebarBackdropClick}
          />
          <div className={`sidebar ${showSidebar ? "open" : ""}`}>
            <div className="sidebar-header">
              <h3>Menu</h3>
              <button
                className="close-sidebar"
                onClick={closeSidebar}
                title="Close menu"
              >
                <X size={20} />
              </button>
            </div>

            <div className="sidebar-content">
              {/* Profile Section */}
              <div className="sidebar-section">
                <h4>Profile</h4>
                {user ? (
                  <Link
                    to="/profile"
                    className="profile-link"
                    onClick={closeSidebar}
                  >
                    <UserCircle size={18} />
                    View Profile
                  </Link>
                ) : (
                  <button
                    className="profile-link"
                    onClick={() => {
                      closeSidebar();
                      setShowLogin(true);
                    }}
                  >
                    <UserCircle size={18} />
                    Login / Register
                  </button>
                )}
              </div>

              {/* Categories Section */}
              <div className="sidebar-section">
                <h4>Categories</h4>
                <ul className="categories-list">
                  {categories.map((category) => (
                    <li key={category.id}>
                      <button
                        className="category-item"
                        onClick={() => handleCategoryClick(category.id)}
                      >
                        {category.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Quick Links */}
              <div className="sidebar-section">
                <h4>Quick Links</h4>
                <ul className="categories-list">
                  <li>
                    <Link
                      to="/"
                      className="category-item"
                      onClick={closeSidebar}
                    >
                      <Home size={16} style={{ marginRight: "12px" }} />
                      Home
                    </Link>
                  </li>
                  {user && (
                    <>
                      <li>
                        <Link
                          to="/orders"
                          className="category-item"
                          onClick={closeSidebar}
                        >
                          My Orders
                        </Link>
                      </li>
                      {user.role === "admin" && (
                        <li>
                          <Link
                            to="/admin"
                            className="category-item"
                            onClick={closeSidebar}
                          >
                            Admin Dashboard
                          </Link>
                        </li>
                      )}
                    </>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Search Modal */}
      {showSearchModal && (
        <div className="search-modal" onClick={handleBackdropClick}>
          <div className="search-modal-content">
            <div className="search-header">
              <div className="search-input-container">
                <Search className="search-icon" />
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search posters by title, category, or price..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                />
                <button
                  className="close-search-btn"
                  onClick={closeSearchModal}
                  title="Close search"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="search-body">
              <div className="search-status">
                {searchQuery === ""
                  ? "Type to search through our collection"
                  : loading
                  ? `Searching for "${searchQuery}"...`
                  : `Found ${searchResults.length} result${
                      searchResults.length !== 1 ? "s" : ""
                    } for "${searchQuery}"`}
              </div>

              <div className="search-results">
                {loading ? (
                  <div className="loading-state">
                    <div className="spinner-border text-primary mb-3" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                    <p>Searching our collection...</p>
                  </div>
                ) : searchQuery === "" ? (
                  <div className="search-hint">
                    <div className="hint-content">
                      <h3>💡 Search Tips</h3>
                      <p>
                        Try searching for: "urban", "desert", "neon", "cairo"<br />
                        Press Enter to select the first result • Press Escape to close
                      </p>
                    </div>
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="no-results">
                    <SearchX size={48} />
                    <p className="no-results-title">
                      No posters found matching "{searchQuery}"
                    </p>
                    <p className="no-results-subtitle">
                      Try different keywords or browse our categories
                    </p>
                  </div>
                ) : (
                  <div className="results-grid">
                    {searchResults.map((poster) => (
                      <button
                        key={poster.id}
                        className="poster-result"
                        onClick={() => handlePosterClick(poster)}
                      >
                        <img
                          src={poster.image_url}
                          alt={poster.title}
                          onError={(e) => {
                            e.target.src = "https://via.placeholder.com/60x80?text=No+Image";
                          }}
                          className="poster-image"
                        />
                        <div className="poster-info">
                          <h4 className="poster-title">{poster.title}</h4>
                          <p className="poster-category">{poster.category_name}</p>
                          <p className="poster-price">LE {poster.price}</p>
                          {poster.stock > 0 ? (
                            <small className="in-stock">In Stock ({poster.stock})</small>
                          ) : (
                            <small className="out-of-stock">Out of Stock</small>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modals */}
      <LoginModal
        show={showLogin}
        onHide={() => setShowLogin(false)}
        onRegisterClick={() => {
          setShowLogin(false);
          setShowRegister(true);
        }}
        onSuccess={handleSuccessfulLogin}
      />
      <RegisterModal
        show={showRegister}
        onHide={() => setShowRegister(false)}
        onLoginClick={() => {
          setShowRegister(false);
          setShowLogin(true);
        }}
        onSuccess={handleSuccessfulLogin}
      />
    </>
  );
}

export default Navbar;