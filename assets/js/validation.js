/* ============================================================================
   SeatPulse — Level 4: Client-Side Form Validation (assets/js/validation.js)
   Purpose:
     - Modular validation utilities for the interactive booking form.
     - Exposes window.SeatPulseValidation (works natively over file:// or HTTP).
   Rules Enforced:
     - Full Name: non-empty after trim, minimum 2 characters.
     - Email Address: non-empty, valid structure via regular expression.
     - Event Selection: a valid event option must be chosen.
     - Ticket Count: numeric whole number strictly greater than 0 (max 10).
   ============================================================================ */

(() => {
  'use strict';

  const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const MIN_TICKETS_PER_BOOKING = 1;
  const MAX_TICKETS_PER_BOOKING = 10;

  /**
   * Validate user full name.
   * @param {string} rawValue
   * @returns {string} Empty string if valid, otherwise error message.
   */
  function validateName(rawValue) {
    const value = String(rawValue ?? '').trim();
    if (!value) {
      return 'Please enter your full name.';
    }
    if (value.length < 2) {
      return 'Full name must be at least 2 characters long.';
    }
    return '';
  }

  /**
   * Validate user email address format via regex.
   * @param {string} rawValue
   * @returns {string} Empty string if valid, otherwise error message.
   */
  function validateEmail(rawValue) {
    const value = String(rawValue ?? '').trim();
    if (!value) {
      return 'Please enter your email address.';
    }
    if (!EMAIL_REGEX.test(value)) {
      return 'Please enter a valid email address (e.g., name@example.com).';
    }
    return '';
  }

  /**
   * Validate that an event has been selected from the dropdown.
   * @param {string} rawValue
   * @returns {string} Empty string if valid, otherwise error message.
   */
  function validateEvent(rawValue) {
    const value = String(rawValue ?? '').trim();
    if (!value) {
      return 'Please select an event from the list.';
    }
    return '';
  }

  /**
   * Validate ticket quantity (whole number > 0 and <= MAX_TICKETS_PER_BOOKING).
   * @param {string|number} rawValue
   * @returns {string} Empty string if valid, otherwise error message.
   */
  function validateTicketCount(rawValue) {
    const text = String(rawValue ?? '').trim();
    if (!text) {
      return 'Please enter the number of tickets.';
    }
    const count = Number(text);
    if (!Number.isFinite(count) || !Number.isInteger(count)) {
      return 'Ticket count must be a whole number.';
    }
    if (count < MIN_TICKETS_PER_BOOKING) {
      return `Ticket count must be at least ${MIN_TICKETS_PER_BOOKING}.`;
    }
    if (count > MAX_TICKETS_PER_BOOKING) {
      return `Maximum ${MAX_TICKETS_PER_BOOKING} tickets allowed per booking.`;
    }
    return '';
  }

  /**
   * Run all booking form validators at once.
   * @param {{ fullName: string, email: string, eventId: string, quantity: string|number }} values
   * @returns {{ isValid: boolean, errors: { fullName: string, email: string, eventId: string, quantity: string } }}
   */
  function validateBookingForm(values) {
    const errors = {
      fullName: validateName(values.fullName),
      email: validateEmail(values.email),
      eventId: validateEvent(values.eventId),
      quantity: validateTicketCount(values.quantity)
    };

    const isValid = Object.values(errors).every((msg) => msg === '');
    return { isValid, errors };
  }

  /**
   * Render an inline validation error message for a field.
   * @param {HTMLElement|null} fieldEl
   * @param {HTMLElement|null} errorEl
   * @param {string} message
   */
  function setFieldError(fieldEl, errorEl, message) {
    if (!fieldEl) return;
    fieldEl.classList.add('is-invalid');
    fieldEl.classList.remove('is-valid');
    fieldEl.setAttribute('aria-invalid', 'true');
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    }
  }

  /**
   * Clear an inline error and optionally mark the field valid.
   * @param {HTMLElement|null} fieldEl
   * @param {HTMLElement|null} errorEl
   * @param {boolean} [markValid=false]
   */
  function clearFieldError(fieldEl, errorEl, markValid = false) {
    if (!fieldEl) return;
    fieldEl.classList.remove('is-invalid');
    fieldEl.removeAttribute('aria-invalid');
    if (markValid) {
      fieldEl.classList.add('is-valid');
    } else {
      fieldEl.classList.remove('is-valid');
    }
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
  }

  window.SeatPulseValidation = {
    EMAIL_REGEX,
    MIN_TICKETS_PER_BOOKING,
    MAX_TICKETS_PER_BOOKING,
    validateName,
    validateEmail,
    validateEvent,
    validateTicketCount,
    validateBookingForm,
    setFieldError,
    clearFieldError
  };
})();
