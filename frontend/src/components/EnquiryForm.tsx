import { useState, type FormEvent } from "react";
import type { EnquiryRequest } from "../api/types.js";
import { apiClient } from "../api/client.js";

interface EnquiryFormProps {
  productId: string;
}

interface FormValues {
  name: string;
  email: string;
  phone: string;
  message: string;
}

type FieldName = keyof FormValues;
type FieldErrors = Partial<Record<FieldName, string>>;

const initialValues: FormValues = {
  name: "",
  email: "",
  phone: "",
  message: ""
};

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const message = values.message.trim();

  if (name.length < 1 || name.length > 100) {
    errors.name = "Enter your name (up to 100 characters).";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (
    values.phone.length > 0
    && (
      values.phone.length < 6
      || values.phone.length > 20
      || !/^[\d\s()+-]+$/.test(values.phone)
    )
  ) {
    errors.phone = "Phone must be 6–20 characters and use only digits, spaces, +, -, or parentheses.";
  }
  if (message.length < 1 || message.length > 1000) {
    errors.message = "Enter a message (up to 1000 characters).";
  }

  return errors;
}

export function EnquiryForm({ productId }: EnquiryFormProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [website, setWebsite] = useState("");

  function updateField(field: FieldName, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!(field in current)) {
        return current;
      }
      const next = { ...current };
      delete next[field];
      return next;
    });
    setSubmitError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validate(values);
    setErrors(validationErrors);
    setSubmitError(null);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const enquiry: EnquiryRequest = {
      productId,
      name: values.name.trim(),
      email: values.email.trim(),
      ...(values.phone ? { phone: values.phone } : {}),
      message: values.message.trim(),
      website
    };

    setSubmitting(true);
    try {
      await apiClient.submitEnquiry(enquiry);
      setSubmitted(true);
    } catch (reason) {
      setSubmitError(
        reason instanceof Error ? reason.message : "The enquiry could not be sent. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="enquiry-success" role="status">
        <h2 className="section-title">Thank you for your enquiry.</h2>
        <p>Our team has received your message and will be in touch.</p>
      </div>
    );
  }

  return (
    <form className="enquiry-form" noValidate onSubmit={submit}>
      <div className="enquiry-form__field">
        <label htmlFor="enquiry-name">Name</label>
        <input
          autoComplete="name"
          id="enquiry-name"
          maxLength={100}
          onChange={(event) => updateField("name", event.target.value)}
          required
          aria-describedby={errors.name ? "enquiry-name-error" : undefined}
          aria-invalid={Boolean(errors.name)}
          value={values.name}
        />
        {errors.name && <p className="field-error" id="enquiry-name-error">{errors.name}</p>}
      </div>

      <div className="enquiry-form__field">
        <label htmlFor="enquiry-email">Email</label>
        <input
          autoComplete="email"
          id="enquiry-email"
          maxLength={254}
          onChange={(event) => updateField("email", event.target.value)}
          required
          aria-describedby={errors.email ? "enquiry-email-error" : undefined}
          aria-invalid={Boolean(errors.email)}
          type="email"
          value={values.email}
        />
        {errors.email && <p className="field-error" id="enquiry-email-error">{errors.email}</p>}
      </div>

      <div className="enquiry-form__field">
        <label htmlFor="enquiry-phone">Phone <span>(optional)</span></label>
        <input
          autoComplete="tel"
          id="enquiry-phone"
          maxLength={20}
          onChange={(event) => updateField("phone", event.target.value)}
          aria-describedby={errors.phone ? "enquiry-phone-error" : undefined}
          aria-invalid={Boolean(errors.phone)}
          type="tel"
          value={values.phone}
        />
        {errors.phone && <p className="field-error" id="enquiry-phone-error">{errors.phone}</p>}
      </div>

      <div className="enquiry-form__field">
        <label htmlFor="enquiry-message">Message</label>
        <textarea
          id="enquiry-message"
          maxLength={1000}
          onChange={(event) => updateField("message", event.target.value)}
          required
          aria-describedby={errors.message ? "enquiry-message-error" : undefined}
          aria-invalid={Boolean(errors.message)}
          rows={5}
          value={values.message}
        />
        {errors.message && (
          <p className="field-error" id="enquiry-message-error">{errors.message}</p>
        )}
      </div>

      <div aria-hidden="true" className="honeypot-field">
        <label htmlFor="enquiry-website">Website</label>
        <input
          autoComplete="off"
          id="enquiry-website"
          name="website"
          onChange={(event) => setWebsite(event.target.value)}
          tabIndex={-1}
          value={website}
        />
      </div>

      {submitError && <p className="submit-error" role="alert">{submitError}</p>}

      <button className="button button--primary" disabled={submitting} type="submit">
        {submitting ? "Sending…" : "Send enquiry"}
      </button>
    </form>
  );
}
