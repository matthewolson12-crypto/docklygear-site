const WAITLIST_SHEET_WEBHOOK_URL = "";

const FORMSUBMIT_URL = "https://formsubmit.co/ajax/info@docklygear.com";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function showConfirmation(signup) {
  signup.innerHTML =
    '<div class="confirm" role="status" aria-live="polite">' +
    '<p class="confirm-kicker">First-Run Waitlist</p>' +
    '<p class="confirm-title">You\'re on the First-Run list.</p>' +
    "</div>";
}

function setError(form, message) {
  let error = form.querySelector("#waitlist-error");
  const email = form.querySelector('input[name="email"]');
  if (!message) {
    if (error) error.remove();
    if (email) email.removeAttribute("aria-invalid");
    return;
  }
  if (!error) {
    error = document.createElement("p");
    error.className = "form-error";
    error.id = "waitlist-error";
    error.setAttribute("role", "alert");
    form.appendChild(error);
  }
  error.textContent = message;
  if (email) {
    email.setAttribute("aria-invalid", "true");
    email.setAttribute("aria-describedby", "waitlist-error");
  }
}

async function postSheet(email, name) {
  if (!WAITLIST_SHEET_WEBHOOK_URL) return;
  try {
    await fetch(WAITLIST_SHEET_WEBHOOK_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        timestamp: new Date().toISOString(),
        email: email,
        name: name,
        source: "docklygear.com",
      }),
    });
  } catch (error) {
    // The sheet webhook is optional. A failed sheet write should not hide a delivered signup.
  }
}

async function postFormSubmit(email, name) {
  const response = await fetch(FORMSUBMIT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      name: name,
      email: email,
      _subject: "New Dockly First-Run Waitlist Signup",
      _captcha: "false",
      _template: "table",
      _autoresponse:
        "You're officially on the DOCKLY First-Run Waitlist — we're thrilled to have you with us! " +
        "You're locked in for early launch access, 20% Founder's Pricing, and first pick on Core & Sport/XL colors " +
        "the moment our first production run opens. Thanks for being here from day one. — The DOCKLY Team | docklygear.com",
    }),
  });
  const data = await response.json().catch(function () {
    return {};
  });
  const failed =
    !response.ok ||
    data.success === false ||
    data.success === "false";
  if (failed) {
    throw new Error("formsubmit");
  }
}

function bindWaitlist() {
  const signup = document.getElementById("waitlist");
  const form = document.getElementById("waitlist-form");
  if (!signup || !form) return;

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const name = form.querySelector('input[name="name"]').value.trim();
    const email = form.querySelector('input[name="email"]').value.trim();
    const company = form.querySelector('input[name="company"]').value.trim();
    const button = form.querySelector('button[type="submit"]');

    if (!EMAIL_PATTERN.test(email)) {
      setError(form, "Enter a valid email address.");
      return;
    }

    if (company) {
      showConfirmation(signup);
      return;
    }

    button.disabled = true;
    button.textContent = "Joining…";
    setError(form, "");

    try {
      await postFormSubmit(email, name);
      postSheet(email, name);
      showConfirmation(signup);
    } catch (error) {
      setError(form, "Something went wrong. Try again.");
      button.disabled = false;
      button.textContent = "Join the First-Run Waitlist";
    }
  });
}

document.addEventListener("DOMContentLoaded", bindWaitlist);
