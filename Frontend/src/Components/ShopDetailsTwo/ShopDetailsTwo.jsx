
import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  Star,
  ArrowUpRight,
  ShoppingCart,
  ArrowLeft,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { useShop } from "../../context/ShopContext";

import "./ShopDetailsTwo.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const stripHtml = (html = "") =>
  String(html).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

const ShopDetailsTwo = ({
  onProductClick,
  onAddToCart,
  autoPlay = true,
  speed = 32,
}) => {
  const { addToCart } = useShop();
  const [products, setProducts] = useState([]);

  useEffect(() => {
    let isMounted = true;
    const fetchProducts = async () => {
      try {
        const res = await axios.get(`${API_URL}/products?limit=20`);
        if (isMounted && res.data?.success && Array.isArray(res.data.products)) {
          const mapped = res.data.products.map((p) => {
            const price = Number(p.price) || 0;
            const disc = Number(p.discount) || 0;
            const oldPrice =
              Number(p.oldPrice) > price
                ? Number(p.oldPrice)
                : disc > 0 && disc < 100
                ? Math.round(price / (1 - disc / 100))
                : 0;
            return {
              id: p._id || p.id,
              _id: p._id,
              name: p.title || p.name || "Alka Drops Product",
              category: p.category || "Alkaline Water",
              description: stripHtml(p.description || ""),
              price,
              oldPrice,
              rating: Number(p.rating) || 4.8,
              reviews: Number(p.reviewsCount) || 0,
              badge: p.badge || "",
              image: p.image || "",
              size: p.liter || p.size || "Standard",
            };
          });
          setProducts(mapped);
        }
      } catch (err) {
        console.error("Failed to load related products:", err);
        if (isMounted) setProducts([]);
      }
    };
    fetchProducts();
    return () => {
      isMounted = false;
    };
  }, []);

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price);

  const handleProductClick = (product) => {
    if (onProductClick) {
      onProductClick(product);
    }
  };

  const handleAddToCart = (event, product) => {
    event.stopPropagation();

    if (onAddToCart) {
      onAddToCart(product);
    } else {
      addToCart(product);
    }
  };

  // Duplicate products for marquee only when items exist
  const sliderProducts = products.length > 0 ? [...products, ...products] : [];

  return (
    <section className="ShopDetailsTwo">
      <div className="ShopDetailsTwo-container">

        {/* SECTION HEADER */}
        <div className="ShopDetailsTwo-header">
          <div className="ShopDetailsTwo-headingContent">
            <span className="ShopDetailsTwo-eyebrow">
              <Sparkles size={14} />
              EXPLORE MORE
            </span>

            <h2>
              Related <span>Products</span>
            </h2>

            <p>
              Discover more premium products carefully selected
              for your everyday needs.
            </p>
          </div>

          <div className="ShopDetailsTwo-headerRight">
            <span className="ShopDetailsTwo-productCount">
              {products.length} PRODUCTS
            </span>

            <div className="ShopDetailsTwo-navigation">
              <button
                type="button"
                onClick={() =>
                  document
                    .querySelector(".ShopDetailsTwo-track")
                    ?.scrollBy({ left: -350, behavior: "smooth" })
                }
                aria-label="Scroll products left"
              >
                <ArrowLeft size={19} />
              </button>

              <button
                type="button"
                onClick={() =>
                  document
                    .querySelector(".ShopDetailsTwo-track")
                    ?.scrollBy({ left: 350, behavior: "smooth" })
                }
                aria-label="Scroll products right"
              >
                <ArrowRight size={19} />
              </button>
            </div>
          </div>
        </div>

        {/* PRODUCT SLIDER */}
        <div
          className={`ShopDetailsTwo-slider ${
            autoPlay ? "ShopDetailsTwo-sliderAuto" : ""
          }`}
        >
          <div
            className="ShopDetailsTwo-track"
            style={{
              "--ShopDetailsTwo-speed": `${speed}s`,
            }}
          >
            {sliderProducts.map((product, index) => (
              <article
                className="ShopDetailsTwo-card"
                key={`${product.id}-${index}`}
                onClick={() => handleProductClick(product)}
              >
                {/* PRODUCT IMAGE */}
                <div className="ShopDetailsTwo-imageWrapper">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="ShopDetailsTwo-productImage"
                    loading="lazy"
                  />

                  {product.badge && (
                    <span className="ShopDetailsTwo-badge">
                      {product.badge}
                    </span>
                  )}

                  <button
                    type="button"
                    className="ShopDetailsTwo-quickView"
                    aria-label={`View ${product.name}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      handleProductClick(product);
                    }}
                  >
                    <ArrowUpRight size={19} />
                  </button>

                  <button
                    type="button"
                    className="ShopDetailsTwo-imageAdd"
                    onClick={(event) =>
                      handleAddToCart(event, product)
                    }
                  >
                    <ShoppingCart size={16} />
                    Add to Cart
                  </button>
                </div>

                {/* PRODUCT INFORMATION */}
                <div className="ShopDetailsTwo-content">
                  <span className="ShopDetailsTwo-category">
                    {product.category}
                  </span>

                  <h3>{product.name}</h3>

                  <p className="ShopDetailsTwo-description">
                    {product.description}
                  </p>

                  <div className="ShopDetailsTwo-rating">
                    <div className="ShopDetailsTwo-stars">
                      <Star
                        size={13}
                        fill="#F5AB36"
                        color="#F5AB36"
                      />
                      <strong>{product.rating}</strong>
                    </div>

                    <span>({product.reviews} reviews)</span>
                  </div>

                  <div className="ShopDetailsTwo-footer">
                    <div className="ShopDetailsTwo-price">
                      <strong>{formatPrice(product.price)}</strong>
                      {product.oldPrice > product.price && (
                        <del>{formatPrice(product.oldPrice)}</del>
                      )}
                    </div>

                    <button
                      type="button"
                      className="ShopDetailsTwo-addButton"
                      aria-label={`Add ${product.name} to cart`}
                      onClick={(event) =>
                        handleAddToCart(event, product)
                      }
                    >
                      <ArrowUpRight size={19} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* BOTTOM INFORMATION */}
        <div className="ShopDetailsTwo-bottom">
          <div className="ShopDetailsTwo-bottomLine"></div>
          <span>
            Discover quality. Experience freshness.
          </span>
          <div className="ShopDetailsTwo-bottomLine"></div>
        </div>

      </div>
    </section>
  );
};

export default ShopDetailsTwo;
