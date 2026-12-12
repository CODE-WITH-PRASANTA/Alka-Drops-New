import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiPackage,
  FiSearch,
  FiFilter,
  FiCheckCircle,
  FiRefreshCw,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiLayers,
  FiDollarSign,
  FiEye,
} from "react-icons/fi";
import axios from "axios";
import "./ProductManagement.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const getAuthConfig = () => {
  const token =
    localStorage.getItem("alka_admin_token") ||
    localStorage.getItem("alka_user_token");
  return {
    withCredentials: true,
    ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
  };
};

const ProductManagement = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(false);

  const fetchProducts = async () => {
    try {
      setIsLoading(true);
      const res = await axios.get(`${API_URL}/products`, getAuthConfig());
      setProducts(Array.isArray(res.data?.products) ? res.data.products : []);
    } catch (err) {
      console.error("Failed to fetch products:", err);
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        !search ||
        (p.title || p.name || "").toLowerCase().includes(search.toLowerCase()) ||
        (p.category || "").toLowerCase().includes(search.toLowerCase());
      const matchCat = categoryFilter === "all" || p.category === categoryFilter;
      return matchSearch && matchCat;
    });
  }, [products, search, categoryFilter]);

  const categories = useMemo(() => {
    return ["all", ...new Set(products.map((p) => p.category).filter(Boolean))];
  }, [products]);

  const stats = useMemo(() => {
    const total = products.length;
    const totalInventory = products.reduce((acc, p) => acc + (p.quantity ?? p.stock ?? 0), 0);
    const avgPrice = Math.round(products.reduce((acc, p) => acc + (p.price || 0), 0) / (total || 1));
    return { total, totalInventory, avgPrice, categoriesCount: categories.length - 1 };
  }, [products, categories]);

  return (
    <div className="ProductManagement">
      {/* Header */}
      <header className="ProductManagement-header">
        <div className="ProductManagement-heading">
          <div className="ProductManagement-headingIcon">
            <FiPackage />
          </div>
          <h1>Product Management</h1>
        </div>
        <div className="ProductManagement-actions">
          <button type="button" className="ProductManagement-btn secondary" onClick={fetchProducts}>
            <FiRefreshCw className={isLoading ? "spin" : ""} /> <span>Sync</span>
          </button>
        </div>
      </header>

      {/* Metrics Row */}
      <div className="ProductManagement-statsGrid">
        <div className="ProductManagement-statCard">
          <div className="ProductManagement-statIcon total"><FiPackage /></div>
          <div><span className="ProductManagement-statLabel">Total Products</span><span className="ProductManagement-statValue">{stats.total}</span></div>
        </div>
        <div className="ProductManagement-statCard">
          <div className="ProductManagement-statIcon stock"><FiLayers /></div>
          <div><span className="ProductManagement-statLabel">Stock on Hand</span><span className="ProductManagement-statValue">{stats.totalInventory.toLocaleString()} units</span></div>
        </div>
        <div className="ProductManagement-statCard">
          <div className="ProductManagement-statIcon price"><FiDollarSign /></div>
          <div><span className="ProductManagement-statLabel">Average Price</span><span className="ProductManagement-statValue">₹{stats.avgPrice}</span></div>
        </div>
        <div className="ProductManagement-statCard">
          <div className="ProductManagement-statIcon cat"><FiCheckCircle /></div>
          <div><span className="ProductManagement-statLabel">Categories</span><span className="ProductManagement-statValue">{stats.categoriesCount} Active</span></div>
        </div>
      </div>

      {/* Control Bar */}
      <div className="ProductManagement-controlBar">
        <div className="ProductManagement-searchBox">
          <FiSearch className="ProductManagement-searchIcon" />
          <input
            type="text"
            placeholder="Search products by title, size, or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="ProductManagement-filterGroup">
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            {categories.map((c) => (
              <option key={c} value={c}>{c === "all" ? "All Categories" : c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Products Grid */}
      <div className="ProductManagement-grid">
        {filteredProducts.map((p) => (
          <div key={p._id} className="ProductManagement-card">
            <div className="ProductManagement-imgBox">
              <img
                src={p.image || p.coverImage || ""}
                alt={p.title || p.name}
              />
              <span className="ProductManagement-catBadge">{p.category || "Water"}</span>
              <span className="ProductManagement-sizeBadge">{p.liter || "Standard"}</span>
            </div>
            <div className="ProductManagement-body">
              <h3 className="ProductManagement-title">{p.title || p.name}</h3>
              <div className="ProductManagement-meta">
                <span className="ProductManagement-price">₹{p.price}</span>
                {(p.oldPrice || p.originalPrice) && (
                  <span className="ProductManagement-oldPrice">₹{p.oldPrice || p.originalPrice}</span>
                )}
                <span className="ProductManagement-stock">Stock: {p.quantity ?? p.stock ?? 0}</span>
              </div>
              <div className="ProductManagement-footer">
                <span className="ProductManagement-statusPill active"><FiCheckCircle /> Active</span>
                <div className="ProductManagement-btnGroup">
                  <button
                    type="button"
                    className="ProductManagement-iconBtn"
                    title="Edit in Add Stock"
                    onClick={() => navigate(`/admin/shop/add-stock?edit=${p._id || p.id}`)}
                  >
                    <FiEdit2 />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProductManagement;

