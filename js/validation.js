const form = document.getElementById("feedbackForm");
const product = document.getElementById("product");
const length = document.getElementById("length");
const complexityRadios = Array.from(form.querySelectorAll('input[name="Складність"]'));
const username = document.getElementById("username");
const email = document.getElementById("email");
const phone = document.getElementById("phone");
const message = document.getElementById("message");
const agreement = document.getElementById("agreement");
const submitButton = document.getElementById("submitButton");
const javascriptRequiredMessage = document.getElementById("javascript-required-message");
const contactMethodError = document.getElementById("contact-method-error");
const successModal = document.getElementById("successModal");
const messageMaxLength = Number(message.dataset.maxlength);
const graphemeSegmenter =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;
const nameRegex =
  /^(?=.{2,50}$)(?!.*[ЪЫЭъыэ])[A-Za-zА-Яа-яҐЄІЇґєії]+(?:[- '’ʼ][A-Za-zА-Яа-яҐЄІЇґєії]+)*$/u;
const phoneRegex = /^\+380[0-9]{9}$/;

let attemptedSubmit = false;
let contactTouched = false;

function getMessageCharacters(value) {
  return graphemeSegmenter
    ? Array.from(graphemeSegmenter.segment(value), ({ segment }) => segment)
    : Array.from(value);
}

function limitMessageLength() {
  const characters = getMessageCharacters(message.value);
  if (characters.length <= messageMaxLength) {
    return;
  }

  const cursorCharacter = getMessageCharacters(
    message.value.slice(0, message.selectionStart)
  ).length;
  message.value = characters.slice(0, messageMaxLength).join("");
  const cursorPosition = characters
    .slice(0, Math.min(cursorCharacter, messageMaxLength))
    .join("").length;
  message.setSelectionRange(cursorPosition, cursorPosition);
}

function setMessage(element, state, text) {
  if (state === "normal") {
    delete element.dataset.state;
  } else {
    element.dataset.state = state;
  }

  const messageText = element.querySelector("[data-message]");
  if (messageText) {
    messageText.textContent = text;
  } else {
    element.textContent = text;
  }

  const successIcon = element.querySelector("[data-success-icon]");
  if (successIcon) {
    successIcon.classList.toggle("hidden", state !== "success");
  }
}

function setFieldState(field, errorElement, state, text) {
  field.setAttribute("aria-invalid", state === "error" ? "true" : "false");

  if (state === "normal") {
    delete field.dataset.state;
  } else {
    field.dataset.state = state;
  }

  if (errorElement) {
    setMessage(errorElement, state, text);
  }
}

function validateProduct() {
  const valid = product.value !== "";
  const state = valid ? (product.dataset.touched === "true" ? "success" : "normal") : "error";
  setFieldState(
    product,
    document.getElementById("product-error"),
    state,
    !valid ? "Оберіть тип прикраси." : state === "success" ? "Тип прикраси обрано." : ""
  );
  return { valid, focus: product };
}

function validateLength() {
  const value = Number(length.value);
  const valid =
    length.value !== "" &&
    Number.isFinite(value) &&
    value >= Number(length.min) &&
    value <= Number(length.max) &&
    !length.validity.stepMismatch;
  const state = valid ? (length.dataset.touched === "true" ? "success" : "normal") : "error";
  const text = !valid
    ? "Введіть ціле число від 5 до 100 см."
    : state === "success"
      ? "Розмір введено коректно."
      : "";

  setFieldState(length, document.getElementById("length-error"), state, text);
  return { valid, focus: length };
}

function validateComplexity() {
  const selected = complexityRadios.find((radio) => radio.checked);
  const touched = complexityRadios.some((radio) => radio.dataset.touched === "true");

  complexityRadios.forEach((radio) => {
    setFieldState(
      radio,
      null,
      !selected ? "error" : touched && radio === selected ? "success" : "normal",
      ""
    );
  });
  setMessage(
    document.getElementById("complexity-error"),
    selected ? "normal" : "error",
    selected ? "" : "Оберіть складність орнаменту."
  );

  return { valid: Boolean(selected), focus: selected || complexityRadios[0] };
}

function validateUsername() {
  const normalizedName = username.value.trim().normalize("NFC");
  const valid = nameRegex.test(normalizedName);

  if (valid) {
    username.value = normalizedName;
  }

  setFieldState(
    username,
    document.getElementById("username-error"),
    valid ? "success" : "error",
    valid ? "Ім’я введено коректно." : "Введіть ім’я українськими або англійськими літерами (2–50 символів)."
  );
  return { valid, focus: username };
}

function validateContacts(showGroupError) {
  const emailValue = email.value;
  const phoneValue = phone.value;
  const emailValid = !emailValue || email.validity.valid;
  const phoneValid = !phoneValue || phoneRegex.test(phoneValue);
  const emailChecked = email.dataset.touched === "true" || attemptedSubmit;
  const phoneChecked = phone.dataset.touched === "true" || attemptedSubmit;
  const hasContact = Boolean(emailValue || phoneValue);
  const groupError = !hasContact && showGroupError;
  const emailState = !emailValid || groupError
    ? "error"
    : emailValue && emailChecked
      ? "success"
      : "normal";
  const phoneState = !phoneValid || groupError
    ? "error"
    : phoneValue && phoneChecked
      ? "success"
      : "normal";

  setFieldState(
    email,
    document.getElementById("email-error"),
    emailState,
    !emailValid
      ? "Введіть коректну адресу email."
      : emailState === "success"
        ? "Email введено коректно."
        : ""
  );
  setFieldState(
    phone,
    document.getElementById("phone-error"),
    phoneState,
    !phoneValid
      ? "Введіть номер у форматі +380XXXXXXXXX."
      : phoneState === "success"
        ? "Телефон введено коректно."
        : ""
  );
  setMessage(
    contactMethodError,
    groupError ? "error" : "normal",
    groupError ? "Вкажіть email або телефон." : ""
  );

  return {
    valid: emailValid && phoneValid && hasContact,
    focus: !emailValid ? email : !phoneValid ? phone : email
  };
}

function validateMessage() {
  const trimmedMessage = message.value.trim();
  const trimmedLength = getMessageCharacters(trimmedMessage).length;
  const hasText = trimmedLength > 0;
  const longEnough = trimmedLength >= 10;
  const withinLimit = getMessageCharacters(message.value).length <= messageMaxLength;
  const valid = hasText && longEnough && withinLimit;
  const errorMessage = !hasText
    ? "Напишіть повідомлення."
    : !longEnough
      ? "Повідомлення має містити щонайменше 10 символів."
      : "Повідомлення має містити не більше 1000 символів.";

  setFieldState(
    message,
    document.getElementById("message-error"),
    valid ? "success" : "error",
    valid ? "Повідомлення додано." : errorMessage
  );
  return { valid, focus: message };
}

function validateAgreement() {
  const valid = agreement.checked;
  setFieldState(
    agreement,
    document.getElementById("agreement-error"),
    valid ? "success" : "error",
    valid ? "Згоду надано." : "Потрібно надати згоду на обробку даних."
  );
  return { valid, focus: agreement };
}

function validateForm() {
  const results = [
    validateProduct(),
    validateLength(),
    validateComplexity(),
    validateUsername(),
    validateContacts(true),
    validateMessage(),
    validateAgreement()
  ];

  return results.find((result) => !result.valid) || null;
}

function updateContactState() {
  if (contactTouched || attemptedSubmit) {
    validateContacts(contactTouched || attemptedSubmit);
  }
}

function attachFieldValidation(field, validator) {
  field.addEventListener("blur", () => {
    field.dataset.touched = "true";
    validator();
  });

  field.addEventListener("input", () => {
    if (field.dataset.touched === "true" || attemptedSubmit) {
      validator();
    }
  });
}

message.addEventListener("input", limitMessageLength);
attachFieldValidation(username, validateUsername);
attachFieldValidation(message, validateMessage);
attachFieldValidation(length, validateLength);

[email, phone].forEach((field) => {
  field.addEventListener("blur", () => {
    field.dataset.touched = "true";
    contactTouched = true;
    updateContactState();
  });
  field.addEventListener("input", updateContactState);
});

product.addEventListener("change", () => {
  product.dataset.touched = "true";
  validateProduct();
});
complexityRadios.forEach((radio) =>
  radio.addEventListener("change", () => {
    radio.dataset.touched = "true";
    validateComplexity();
  })
);
agreement.addEventListener("blur", validateAgreement);
agreement.addEventListener("change", validateAgreement);

successModal.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    successModal.close();
  }
});
successModal.addEventListener("close", () => submitButton.focus());

form.noValidate = true;
form.addEventListener("submit", (event) => {
  event.preventDefault();
  attemptedSubmit = true;
  const firstInvalid = validateForm();

  if (firstInvalid) {
    firstInvalid.focus.focus();
    firstInvalid.focus.scrollIntoView({ block: "center", behavior: "auto" });
    return;
  }

  successModal.showModal();
});
submitButton.disabled = false;
javascriptRequiredMessage.hidden = true;
