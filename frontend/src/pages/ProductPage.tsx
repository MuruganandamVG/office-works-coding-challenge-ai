import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import type { Product } from "../api/types.js";
import { apiClient } from "../api/client.js";
import { EnquiryForm } from "../components/EnquiryForm.js";
import { ViewState } from "../components/ViewState.js";

export function ProductPage() {
  const { id } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const enquiryDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    if (!id) {
      setError("Product not found.");
      setLoading(false);
      return () => {
        active = false;
      };
    }

    void apiClient.getProduct(id)
      .then((result) => {
        if (active) {
          setProduct(result);
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Could not load this product.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id, reload]);

  useEffect(() => {
    const dialog = enquiryDialog.current;
    if (!dialog) {
      return;
    }

    if (enquiryOpen && !dialog.open) {
      dialog.showModal();
    } else if (!enquiryOpen && dialog.open) {
      dialog.close();
    }
  }, [enquiryOpen]);

  return (
    <>
      <p className="page-eyebrow">Product details</p>
      <ViewState
        empty={false}
        emptyMessage=""
        error={error}
        loading={loading}
        loadingKind="detail"
        onRetry={() => setReload((value) => value + 1)}
      />
      {!loading && !error && product && (
        <article className="product-detail">
          <div className="product-detail__image-wrap">
            <img className="product-detail__image" src={product.image} alt={product.title} />
          </div>
          <div className="product-detail__content">
            <p className="page-eyebrow">{product.category}</p>
            <h1 className="page-title">{product.title}</h1>
            <p className="product-detail__rating">
              <span aria-hidden="true">★</span> {product.rating.rate} / 5
              <span className="product-detail__rating-count">({product.rating.count} reviews)</span>
            </p>
            <p className="product-detail__price">${product.price.toFixed(2)}</p>
            <p className="product-detail__description">{product.description}</p>
            <button
              aria-controls="product-enquiry"
              aria-expanded={enquiryOpen}
              className="button button--primary product-detail__enquire"
              onClick={() => setEnquiryOpen(true)}
              type="button"
            >
              Enquire
            </button>
          </div>
        </article>
      )}
      {!loading && !error && product && (
        <dialog
          aria-labelledby="enquiry-heading"
          className="enquiry-dialog"
          id="product-enquiry"
          onClose={() => setEnquiryOpen(false)}
          ref={enquiryDialog}
        >
          <div className="enquiry-dialog__header">
            <h2 className="section-title" id="enquiry-heading">Ask us about this product</h2>
            <button
              aria-label="Close enquiry form"
              className="enquiry-dialog__close"
              onClick={() => setEnquiryOpen(false)}
              type="button"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <EnquiryForm productId={String(product.id)} />
        </dialog>
      )}
    </>
  );
}
