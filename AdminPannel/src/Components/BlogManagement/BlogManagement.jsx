
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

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

import {
  FiGrid,
  FiList,
  FiSearch,
  FiFilter,
  FiChevronDown,
  FiMoreVertical,
  FiEye,
  FiEdit2,
  FiTrash2,
  FiCalendar,
  FiUser,
  FiPlus,
  FiArrowUpRight,
  FiCheckCircle,
  FiClock,
  FiFileText,
  FiX,
  FiImage,
  FiMapPin,
  FiTag,
  FiFolder,
  FiFile,
  FiMessageSquare,
} from "react-icons/fi";

import "./BlogManagement.css";

const categories = [
  "Hydration & Health",
  "Water Quality & Purity",
  "Eco & Refills",
  "Delivery Updates",
  "Alkaline Benefits",
  "Industry News",
  "Other",
];

const statusOptions = [
  "Published",
  "Draft",
  "Scheduled",
];

/* =========================================================
   HELPERS
========================================================= */

/* =========================================================
   HELPERS
========================================================= */

const getTags = (tags) => {
  if (Array.isArray(tags)) return tags;

  if (typeof tags === "string") {
    return tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
  }

  return [];
};

const getImage = (blog) => {
  const image = blog.featuredImage || blog.coverImage || blog.mainImage || blog.image;

  if (!image) return "";

  if (typeof image === "string") return image;

  return image.data || image.preview || image.url || "";
};

const getAuthor = (blog) =>
  blog.postedBy || blog.authorName || blog.author || "Admin";

const getDescription = (blog) => {
  const description = blog.description || blog.excerpt || "";

  return description
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 150);
};

const getDate = (blog) =>
  blog.createdAt || blog.publishDate || blog.date || "";

const formatDate = (date) => {
  if (!date) return "—";

  try {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(date);
  }
};

/* =========================================================
   MAIN COMPONENT
========================================================= */

const BlogManagement = () => {
  const navigate = useNavigate();

  const [blogs, setBlogs] = useState([]);
  const [isLoadingBlogs, setIsLoadingBlogs] = useState(true);

  // Fetch all blogs from MongoDB Backend via Axios
  const fetchBlogsFromBackend = async () => {
    try {
      setIsLoadingBlogs(true);
      const res = await axios.get(`${API_URL}/blogs`, getAuthConfig());
      const data = res.data;
      if (data.success && Array.isArray(data.blogs)) {
        setBlogs(data.blogs);
      } else {
        setBlogs([]);
      }
    } catch (err) {
      console.error("Could not load blogs from backend:", err);
      setBlogs([]);
    } finally {
      setIsLoadingBlogs(false);
    }
  };

  useEffect(() => {
    fetchBlogsFromBackend();
  }, []);

  const [viewMode, setViewMode] = useState("grid");

  const [search, setSearch] = useState("");

  const [categoryFilter, setCategoryFilter] =
    useState("All Categories");

  const [dbCategories, setDbCategories] = useState([]);

  useEffect(() => {
    axios.get(`${API_URL}/categories?status=active`, getAuthConfig())
      .then((res) => {
        if (res.data?.success && Array.isArray(res.data.categories)) {
          setDbCategories(res.data.categories.map((c) => c.name));
        }
      })
      .catch(() => {});
  }, []);

  const [statusFilter, setStatusFilter] =
    useState("All Status");

  const [sortBy, setSortBy] = useState("newest");

  const [currentPage, setCurrentPage] = useState(1);

  const [openMenu, setOpenMenu] = useState(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (openMenu && !e.target.closest(".BlogManagement-cardMenu")) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, [openMenu]);

  const [selectedBlog, setSelectedBlog] = useState(null);

  const [deleteId, setDeleteId] = useState(null);

  const [notice, setNotice] = useState("");

  const itemsPerPage = 6;

  /* =====================================================
     CREATE BLOG -> REDIRECT TO BLOG POST
  ===================================================== */

  const handleCreate = () => {
    setOpenMenu(null);
    navigate("/admin/blog-post");
  };

  /* =====================================================
     EDIT BLOG -> REDIRECT TO BLOG POST WITH DATA FILLED
  ===================================================== */

  const handleEdit = (blog) => {
    setOpenMenu(null);
    setSelectedBlog(null);
    const targetId = blog._id || blog.id;
    navigate(`/admin/blog-post?id=${targetId}`, {
      state: {
        blog,
        isEditing: true,
      },
    });
  };

  /* =====================================================
     CATEGORY FILTERS
  ===================================================== */

  const availableCategories = useMemo(
    () => [
      "All Categories",
      ...new Set([
        ...dbCategories,
        ...blogs.map((blog) => blog.category).filter(Boolean),
      ]),
    ],
    [blogs, dbCategories]
  );

  /* =====================================================
     FILTER AND SORT
  ===================================================== */

  const filteredBlogs = useMemo(() => {
    const query = search.trim().toLowerCase();

    return blogs
      .filter((blog) => {
        const tags = getTags(blog.tags);

        const matchesSearch =
          !query ||
          (blog.title || "").toLowerCase().includes(query) ||
          getAuthor(blog).toLowerCase().includes(query) ||
          (blog.category || "").toLowerCase().includes(query) ||
          (blog.code || blog.blogCode || "")
            .toLowerCase()
            .includes(query) ||
          (blog.location || "").toLowerCase().includes(query) ||
          tags.some((tag) =>
            tag.toLowerCase().includes(query)
          );

        const matchesCategory =
          categoryFilter === "All Categories" ||
          blog.category === categoryFilter;

        const matchesStatus =
          statusFilter === "All Status" ||
          (blog.status || "Published") === statusFilter;

        return (
          matchesSearch &&
          matchesCategory &&
          matchesStatus
        );
      })
      .sort((a, b) => {
        if (sortBy === "oldest") {
          return (
            new Date(getDate(a)) -
            new Date(getDate(b))
          );
        }

        if (sortBy === "title") {
          return (a.title || "").localeCompare(
            b.title || ""
          );
        }

        if (sortBy === "mostViewed") {
          return (b.views || 0) - (a.views || 0);
        }

        return (
          new Date(getDate(b)) -
          new Date(getDate(a))
        );
      });
  }, [
    blogs,
    search,
    categoryFilter,
    statusFilter,
    sortBy,
  ]);

  /* =====================================================
     PAGINATION
  ===================================================== */

  const totalPages = Math.max(
    1,
    Math.ceil(filteredBlogs.length / itemsPerPage)
  );

  const safePage = Math.min(currentPage, totalPages);

  const startIndex = (safePage - 1) * itemsPerPage;

  const visibleBlogs = filteredBlogs.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  /* =====================================================
     STATISTICS
  ===================================================== */

  const publishedCount = blogs.filter(
    (blog) => blog.status === "Published"
  ).length;

  const draftCount = blogs.filter(
    (blog) => blog.status === "Draft"
  ).length;

  const scheduledCount = blogs.filter(
    (blog) => blog.status === "Scheduled"
  ).length;

  const totalViews = blogs.reduce(
    (sum, blog) => sum + (Number(blog.views) || 0),
    0
  );

  /* =====================================================
     FILTER HANDLERS
  ===================================================== */

  const changeFilter = (setter, value) => {
    setter(value);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("All Categories");
    setStatusFilter("All Status");
    setSortBy("newest");
    setCurrentPage(1);
  };

  const showNotice = (message) => {
    setNotice(message);
    setOpenMenu(null);
  };

  /* =====================================================
     DELETE BLOG - MONGODB & LOCAL
  ===================================================== */

  const handleDelete = async () => {
    if (deleteId === null) return;

    try {
      if (typeof deleteId === "string" && deleteId.length >= 12) {
        await axios.delete(`${API_URL}/blogs/${deleteId}`, getAuthConfig());
      }

      setBlogs((previous) =>
        previous.filter(
          (blog) => (blog._id || blog.id) !== deleteId
        )
      );

      if ((selectedBlog?._id || selectedBlog?.id) === deleteId) {
        setSelectedBlog(null);
      }

      setDeleteId(null);
      showNotice("Blog post deleted successfully.");
      fetchBlogsFromBackend();
    } catch (err) {
      console.error("Delete blog error:", err);
      showNotice("Error communicating with database.");
    }
  };

  /* =====================================================
     CHANGE STATUS - MONGODB & LOCAL
  ===================================================== */

  const handleStatusChange = async (blog) => {
    const id = blog._id || blog.id;
    const currentStatus = (blog.status || "published").toLowerCase();
    const nextStatus = currentStatus === "published" ? "draft" : "published";

    try {
      if (typeof id === "string" && id.length >= 12) {
        await axios.put(`${API_URL}/blogs/${id}`, { status: nextStatus }, getAuthConfig());
      }

      setBlogs((previous) =>
        previous.map((item) =>
          (item._id || item.id) === id
            ? {
                ...item,
                status: nextStatus,
                updatedAt: new Date().toISOString(),
              }
            : item
        )
      );

      if ((selectedBlog?._id || selectedBlog?.id) === id) {
        setSelectedBlog((previous) => ({
          ...previous,
          status: nextStatus,
        }));
      }

      showNotice(`Blog status changed to ${nextStatus}.`);
    } catch (err) {
      console.error("Status update error:", err);
    }
  };

  /* =====================================================
     STATUS COMPONENT
  ===================================================== */

  const renderStatus = (status = "Published") => (
    <span
      className={`BlogManagement-status BlogManagement-status--${status.toLowerCase()}`}
    >
      <span className="BlogManagement-statusDot" />
      {status}
    </span>
  );

  /* =====================================================
     ACTION MENU
  ===================================================== */

  const renderActions = (blog) => {
    const blogId = blog._id || blog.id;
    const isOpen = openMenu === blogId;

    return (
      <div className="BlogManagement-cardMenu" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="BlogManagement-menuTrigger"
          onClick={(e) => {
            e.stopPropagation();
            setOpenMenu(isOpen ? null : blogId);
          }}
          aria-label={`Actions for ${blog.title}`}
          aria-expanded={isOpen}
        >
          <FiMoreVertical />
        </button>

        {isOpen && (
          <div className="BlogManagement-menuDropdown" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => {
                setSelectedBlog(blog);
                setOpenMenu(null);
              }}
            >
              <FiEye />
              View details
            </button>

            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                handleEdit(blog);
              }}
            >
              <FiEdit2 />
              Edit blog
            </button>

            <button
              type="button"
              onClick={() => {
                handleStatusChange(blog);
                setOpenMenu(null);
              }}
            >
              {(blog.status || "published").toLowerCase() === "published" ? (
                <FiClock />
              ) : (
                <FiCheckCircle />
              )}

              {(blog.status || "published").toLowerCase() === "published"
                ? "Move to draft"
                : "Publish post"}
            </button>

            <button
              type="button"
              className="BlogManagement-menuDelete"
              onClick={() => {
                setDeleteId(blog._id || blog.id);
                setOpenMenu(null);
              }}
            >
              <FiTrash2 />
              Delete blog
            </button>
          </div>
        )}
      </div>
    );
  };

  /* =====================================================
     MAIN JSX
  ===================================================== */

  return (
    <div className="BlogManagement">

      {/* HEADER */}

      <div className="BlogManagement-header">

        <div className="BlogManagement-heading">

          <span className="BlogManagement-headingIcon">
            <FiFileText />
          </span>

          <div>
            <span className="BlogManagement-eyebrow">
              RHINO'S EQUIPMENT
            </span>

            <h1>Blog Management</h1>

            <p>
              Manage industry insights, machinery updates
              and company news.
            </p>
          </div>

        </div>

        <button
          type="button"
          className="BlogManagement-createButton"
          onClick={handleCreate}
        >
          <FiPlus />
          Create New Blog
        </button>

      </div>

      {/* NOTIFICATION */}

      {notice && (
        <div className="BlogManagement-notice" role="status">

          <FiCheckCircle />

          <span>{notice}</span>

          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setNotice("")}
          >
            <FiX />
          </button>

        </div>
      )}

      {/* STATISTICS */}

      <div className="BlogManagement-stats">

        <div className="BlogManagement-statCard">
          <span className="BlogManagement-statIcon">
            <FiFileText />
          </span>

          <div>
            <span>Total Posts</span>
            <strong>{blogs.length}</strong>
            <small>All blog entries</small>
          </div>
        </div>

        <div className="BlogManagement-statCard">
          <span className="BlogManagement-statIcon BlogManagement-statIcon--green">
            <FiCheckCircle />
          </span>

          <div>
            <span>Published</span>
            <strong>{publishedCount}</strong>
            <small>Published blog posts</small>
          </div>
        </div>

        <div className="BlogManagement-statCard">
          <span className="BlogManagement-statIcon BlogManagement-statIcon--amber">
            <FiFileText />
          </span>

          <div>
            <span>Drafts</span>
            <strong>{draftCount}</strong>
            <small>Work in progress</small>
          </div>
        </div>

        <div className="BlogManagement-statCard">
          <span className="BlogManagement-statIcon BlogManagement-statIcon--blue">
            <FiEye />
          </span>

          <div>
            <span>Total Views</span>
            <strong>{totalViews.toLocaleString("en-IN")}</strong>
            <small>{scheduledCount} scheduled posts</small>
          </div>
        </div>

      </div>

      {/* BLOG COLLECTION */}

      <section className="BlogManagement-panel">

        <div className="BlogManagement-panelHeader">

          <div>
            <h2>Your Blog Collection</h2>
            <p>
              Browse, edit and organize your blog posts.
            </p>
          </div>

          <div
            className="BlogManagement-viewToggle"
            aria-label="View mode"
          >

            <button
              type="button"
              className={
                viewMode === "grid"
                  ? "BlogManagement-viewButton BlogManagement-viewButton--active"
                  : "BlogManagement-viewButton"
              }
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
            >
              <FiGrid />
            </button>

            <button
              type="button"
              className={
                viewMode === "list"
                  ? "BlogManagement-viewButton BlogManagement-viewButton--active"
                  : "BlogManagement-viewButton"
              }
              onClick={() => setViewMode("list")}
              aria-label="List view"
              aria-pressed={viewMode === "list"}
            >
              <FiList />
            </button>

          </div>

        </div>

        {/* SEARCH AND FILTERS */}

        <div className="BlogManagement-toolbar">

          <label className="BlogManagement-search">

            <FiSearch />

            <input
              type="search"
              value={search}
              onChange={(event) =>
                changeFilter(setSearch, event.target.value)
              }
              placeholder="Search title, author, category..."
              aria-label="Search blog posts"
            />

            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => changeFilter(setSearch, "")}
              >
                <FiX />
              </button>
            )}

          </label>

          <label className="BlogManagement-selectWrap">

            <FiFilter />

            <select
              value={categoryFilter}
              onChange={(event) =>
                changeFilter(
                  setCategoryFilter,
                  event.target.value
                )
              }
              aria-label="Filter by category"
            >
              {availableCategories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <FiChevronDown className="BlogManagement-selectArrow" />

          </label>

          <label className="BlogManagement-selectWrap">

            <select
              value={statusFilter}
              onChange={(event) =>
                changeFilter(
                  setStatusFilter,
                  event.target.value
                )
              }
              aria-label="Filter by status"
            >
              <option value="All Status">All Status</option>

              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <FiChevronDown className="BlogManagement-selectArrow" />

          </label>

          <label className="BlogManagement-selectWrap BlogManagement-sortSelect">

            <select
              value={sortBy}
              onChange={(event) =>
                changeFilter(setSortBy, event.target.value)
              }
              aria-label="Sort blog posts"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="title">Title A–Z</option>
              <option value="mostViewed">Most Viewed</option>
            </select>

            <FiChevronDown className="BlogManagement-selectArrow" />

          </label>

        </div>

        {/* RESULTS COUNT */}

        <div className="BlogManagement-resultsBar">

          <p>
            Showing <strong>{filteredBlogs.length}</strong> blog{" "}
            {filteredBlogs.length === 1 ? "post" : "posts"}
          </p>

          {(search ||
            categoryFilter !== "All Categories" ||
            statusFilter !== "All Status" ||
            sortBy !== "newest") && (
            <button
              type="button"
              onClick={clearFilters}
            >
              <FiX />
              Clear filters
            </button>
          )}

        </div>

        {/* GRID VIEW */}

        {viewMode === "grid" && filteredBlogs.length > 0 && (
          <div className="BlogManagement-grid">

            {visibleBlogs.map((blog) => (
              <article
                className="BlogManagement-card"
                key={blog._id || blog.id}
              >

                <div className="BlogManagement-cardImage">

                  {getImage(blog) ? (
                    <img
                      src={getImage(blog)}
                      alt={blog.title}
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="BlogManagement-noImage">
                      <FiImage />
                    </div>
                  )}

                  <span className="BlogManagement-blogCode">
                    {blog.code || `BLOG-${((blog._id || blog.id || "")).toString().slice(-4).toUpperCase()}`}
                  </span>

                  {renderActions(blog)}

                  <div className="BlogManagement-imageStatus">
                    {renderStatus(blog.status)}
                  </div>

                </div>

                <div className="BlogManagement-cardBody">

                  <span className="BlogManagement-category">
                    {blog.category || "Uncategorized"}
                  </span>

                  <h3>{blog.title}</h3>

                  <p className="BlogManagement-excerpt">
                    {getDescription(blog)}
                  </p>

                  <div className="BlogManagement-author">
                    <FiUser />
                    <span>{getAuthor(blog)}</span>
                  </div>

                  <div className="BlogManagement-cardFooter">

                    <div className="BlogManagement-cardMeta">

                      <span>
                        <FiCalendar />
                        {formatDate(getDate(blog))}
                      </span>

                      <span>
                        <FiEye />
                        {(blog.views || 0).toLocaleString("en-IN")} views
                      </span>

                    </div>

                    <button
                      type="button"
                      className="BlogManagement-viewLink"
                      onClick={() => setSelectedBlog(blog)}
                    >
                      View <FiArrowUpRight />
                    </button>

                  </div>

                </div>

              </article>
            ))}

          </div>
        )}

        {/* LIST VIEW */}

        {viewMode === "list" && filteredBlogs.length > 0 && (
          <div className="BlogManagement-listWrap">

            <table className="BlogManagement-table">

              <thead>
                <tr>
                  <th>Blog Post</th>
                  <th>Category</th>
                  <th>Author</th>
                  <th>Status</th>
                  <th>Views</th>
                  <th>Publish Date</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {visibleBlogs.map((blog) => (
                  <tr key={blog._id || blog.id}>

                    <td>
                      <div className="BlogManagement-listPost">

                        {getImage(blog) ? (
                          <img
                            src={getImage(blog)}
                            alt={blog.title}
                            loading="lazy"
                          />
                        ) : (
                          <div className="BlogManagement-noImage">
                            <FiImage />
                          </div>
                        )}

                        <div>
                          <strong>{blog.title}</strong>

                          <span>
                            {blog.code || `BLOG-${((blog._id || blog.id || "")).toString().slice(-4).toUpperCase()}`}
                          </span>

                          <small>{getDescription(blog)}</small>
                        </div>

                      </div>
                    </td>

                    <td>
                      <span className="BlogManagement-category">
                        {blog.category}
                      </span>
                    </td>

                    <td>
                      <span className="BlogManagement-listAuthor">
                        <FiUser />
                        {getAuthor(blog)}
                      </span>
                    </td>

                    <td>
                      {renderStatus(blog.status)}
                    </td>

                    <td>
                      {(blog.views || 0).toLocaleString("en-IN")}
                    </td>

                    <td>
                      {formatDate(getDate(blog))}
                    </td>

                    <td>
                      <div className="BlogManagement-listActions">

                        <button
                          type="button"
                          aria-label={`View ${blog.title}`}
                          title="View"
                          onClick={() => setSelectedBlog(blog)}
                        >
                          <FiEye />
                        </button>

                        <button
                          type="button"
                          aria-label={`Edit ${blog.title}`}
                          title="Edit"
                          onClick={() => handleEdit(blog)}
                        >
                          <FiEdit2 />
                        </button>

                        <button
                          type="button"
                          className="BlogManagement-listDelete"
                          aria-label={`Delete ${blog.title}`}
                          title="Delete"
                          onClick={() => setDeleteId(blog._id || blog.id)}
                        >
                          <FiTrash2 />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

        {/* EMPTY STATE */}

        {filteredBlogs.length === 0 && (
          <div className="BlogManagement-empty">

            <span>
              <FiImage />
            </span>

            <h3>No blog posts found</h3>

            <p>
              Try changing your search or filters to find a blog.
            </p>

            <button
              type="button"
              onClick={clearFilters}
            >
              Clear all filters
            </button>

          </div>
        )}

        {/* PAGINATION */}

        {filteredBlogs.length > 0 && (
          <div className="BlogManagement-pagination">

            <span>
              Showing {startIndex + 1}–
              {Math.min(
                startIndex + itemsPerPage,
                filteredBlogs.length
              )}{" "}
              of {filteredBlogs.length} posts
            </span>

            <div className="BlogManagement-pageButtons">

              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => setCurrentPage(safePage - 1)}
                aria-label="Previous page"
              >
                ‹
              </button>

              {Array.from(
                { length: totalPages },
                (_, index) => index + 1
              ).map((page) => (
                <button
                  type="button"
                  key={page}
                  className={
                    page === safePage
                      ? "BlogManagement-pageButton--active"
                      : ""
                  }
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                disabled={safePage === totalPages}
                onClick={() => setCurrentPage(safePage + 1)}
                aria-label="Next page"
              >
                ›
              </button>

            </div>

          </div>
        )}

      </section>

      {/* =================================================
         BLOG PREVIEW MODAL
      ================================================= */}

      {selectedBlog && (
        <div
          className="BlogManagement-modalBackdrop"
          onClick={() => setSelectedBlog(null)}
        >

          <section
            className="BlogManagement-detailModal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="BlogManagement-detailTitle"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="BlogManagement-modalHeader">

              <div>
                <span className="BlogManagement-eyebrow">
                  RHINO'S EQUIPMENT
                </span>

                <h2 id="BlogManagement-detailTitle">
                  Blog Details
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedBlog(null)}
                aria-label="Close details"
              >
                <FiX />
              </button>

            </div>

            {getImage(selectedBlog) && (
              <img
                className="BlogManagement-detailImage"
                src={getImage(selectedBlog)}
                alt={selectedBlog.title}
              />
            )}

            <div className="BlogManagement-detailBody">

              <div className="BlogManagement-detailMeta">

                {renderStatus(selectedBlog.status)}

                <span className="BlogManagement-category">
                  {selectedBlog.category}
                </span>

                <span>
                  <FiCalendar />
                  {formatDate(getDate(selectedBlog))}
                </span>

              </div>

              <h3>{selectedBlog.title}</h3>

              <div className="BlogManagement-detailAuthor">
                <FiUser />
                Written by {getAuthor(selectedBlog)}
              </div>

              {selectedBlog.location && (
                <div className="BlogManagement-detailAuthor">
                  <FiMapPin />
                  {selectedBlog.location}
                </div>
              )}

              <div
                className="BlogManagement-detailDescription"
                dangerouslySetInnerHTML={{
                  __html:
                    selectedBlog.description ||
                    `<p>${selectedBlog.excerpt || ""}</p>`,
                }}
              />

             {selectedBlog.quote && (
  <blockquote className="BlogManagement-detailQuote">
    <FiMessageSquare />
    {selectedBlog.quote}
  </blockquote>
)}

              {selectedBlog.otherImages?.length > 0 && (
                <div className="BlogManagement-detailImages">

                  <h4>Other Images</h4>

                  <div>
                    {selectedBlog.otherImages.map((image, index) => (
                      <img
                        key={index}
                        src={
                          typeof image === "string"
                            ? image
                            : image.data || image.preview
                        }
                        alt={image.name || `Blog image ${index + 1}`}
                      />
                    ))}
                  </div>

                </div>
              )}

              {getTags(selectedBlog.tags).length > 0 && (
                <div className="BlogManagement-detailTags">

                  {getTags(selectedBlog.tags).map((tag) => (
                    <span key={tag}>#{tag}</span>
                  ))}

                </div>
              )}

              {(selectedBlog.seoTitle ||
                selectedBlog.seoDescription) && (
                <div className="BlogManagement-detailSEO">

                  <h4>SEO Information</h4>

                  {selectedBlog.seoTitle && (
                    <p>
                      <strong>SEO Title:</strong>{" "}
                      {selectedBlog.seoTitle}
                    </p>
                  )}

                  {selectedBlog.seoDescription && (
                    <p>{selectedBlog.seoDescription}</p>
                  )}

                </div>
              )}

              {selectedBlog.documents?.length > 0 && (
                <div className="BlogManagement-detailDocuments">

                  <h4>Attached Documents</h4>

                  {selectedBlog.documents.map((document, index) => (
                    <div
                      key={index}
                      className="BlogManagement-detailDocument"
                    >
                      <FiFile />

                      <span>
                        {document.name || `Document ${index + 1}`}
                      </span>
                    </div>
                  ))}

                </div>
              )}

            </div>

            <div className="BlogManagement-modalFooter">

              <button
                type="button"
                className="BlogManagement-modalSecondary"
                onClick={() => setSelectedBlog(null)}
              >
                Close
              </button>

              <button
                type="button"
                className="BlogManagement-createButton"
                onClick={() => handleEdit(selectedBlog)}
              >
                <FiEdit2 />
                Edit Blog
              </button>

            </div>

          </section>

        </div>
      )}

      {/* =================================================
         DELETE CONFIRMATION
      ================================================= */}

      {deleteId !== null && (
        <div
          className="BlogManagement-modalBackdrop"
          onClick={() => setDeleteId(null)}
        >

          <section
            className="BlogManagement-confirmModal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="BlogManagement-deleteTitle"
            onClick={(event) => event.stopPropagation()}
          >

            <span className="BlogManagement-deleteIcon">
              <FiTrash2 />
            </span>

            <h2 id="BlogManagement-deleteTitle">
              Delete blog post?
            </h2>

            <p>
              This blog will be removed from your local
              blog collection. This action cannot be undone.
            </p>

            <div className="BlogManagement-confirmActions">

              <button
                type="button"
                className="BlogManagement-modalSecondary"
                onClick={() => setDeleteId(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="BlogManagement-confirmDelete"
                onClick={handleDelete}
              >
                <FiTrash2 />
                Delete Blog
              </button>

            </div>

          </section>

        </div>
      )}

      {/* CLOSE DROPDOWN WHEN CLICKING OUTSIDE */}

      {openMenu !== null && (
        <button
          type="button"
          className="BlogManagement-dismissMenu"
          aria-label="Close actions menu"
          onClick={() => setOpenMenu(null)}
        />
      )}

    </div>
  );
};

export default BlogManagement;
