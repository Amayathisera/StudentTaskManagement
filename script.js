// Library Management System - simple front-end logic.
// Data is kept in the browser's localStorage (no backend needed).

const STORAGE_KEY = "library-books";

const form = document.getElementById("book-form");
const listEl = document.getElementById("book-list");
const searchEl = document.getElementById("search");
const messageEl = document.getElementById("message");
const emptyEl = document.getElementById("empty");
const statsEl = document.getElementById("stats");

let books = loadBooks();

// ---------- Storage ----------
function loadBooks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveBooks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
}

// ---------- Core features ----------
function addBook(title, author, isbn) {
  if (books.some((b) => b.isbn === isbn)) {
    return { ok: false, error: "A book with this ISBN already exists." };
  }
  books.push({ id: Date.now(), title, author, isbn, borrowedBy: null, borrowedOn: null });
  saveBooks();
  return { ok: true };
}

function removeBook(id) {
  books = books.filter((b) => b.id !== id);
  saveBooks();
}

function borrowBook(id, borrower) {
  const book = books.find((b) => b.id === id);
  if (!book || book.borrowedBy) return;
  book.borrowedBy = borrower;
  book.borrowedOn = new Date().toISOString().slice(0, 10);
  saveBooks();
}

function returnBook(id) {
  const book = books.find((b) => b.id === id);
  if (!book) return;
  book.borrowedBy = null;
  book.borrowedOn = null;
  saveBooks();
}

// ---------- Rendering ----------
function showMessage(text, type) {
  messageEl.textContent = text;
  messageEl.className = type;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function render() {
  const query = searchEl.value.trim().toLowerCase();
  const visible = books.filter((b) =>
    [b.title, b.author, b.isbn].some((f) => f.toLowerCase().includes(query))
  );

  listEl.innerHTML = visible
    .map((b) => {
      const borrowed = Boolean(b.borrowedBy);
      const status = borrowed
        ? `<span class="badge borrowed">Borrowed by ${escapeHtml(b.borrowedBy)} (${b.borrowedOn})</span>`
        : `<span class="badge available">Available</span>`;
      const lendBtn = borrowed
        ? `<button class="secondary" data-action="return" data-id="${b.id}">Return</button>`
        : `<button data-action="borrow" data-id="${b.id}">Borrow</button>`;
      return `<tr>
        <td>${escapeHtml(b.title)}</td>
        <td>${escapeHtml(b.author)}</td>
        <td>${escapeHtml(b.isbn)}</td>
        <td>${status}</td>
        <td><div class="actions">${lendBtn}
          <button class="danger" data-action="remove" data-id="${b.id}">Remove</button></div></td>
      </tr>`;
    })
    .join("");

  emptyEl.hidden = books.length > 0;

  const borrowedCount = books.filter((b) => b.borrowedBy).length;
  statsEl.textContent = `${books.length} books, ${borrowedCount} borrowed, ${books.length - borrowedCount} available`;
}

// ---------- Events ----------
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = document.getElementById("title").value.trim();
  const author = document.getElementById("author").value.trim();
  const isbn = document.getElementById("isbn").value.trim();

  const result = addBook(title, author, isbn);
  if (result.ok) {
    showMessage(`Added "${title}".`, "success");
    form.reset();
  } else {
    showMessage(result.error, "error");
  }
  render();
});

listEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const id = Number(btn.dataset.id);

  if (btn.dataset.action === "borrow") {
    const name = prompt("Borrower's name:");
    if (name && name.trim()) borrowBook(id, name.trim());
  } else if (btn.dataset.action === "return") {
    returnBook(id);
  } else if (btn.dataset.action === "remove") {
    if (confirm("Remove this book?")) removeBook(id);
  }
  render();
});

searchEl.addEventListener("input", render);

render();