// Simple Library Management System using browser localStorage.
// Each book has a unique ID, title, author, category and total quantity.
// Each lending record stores the borrower and return status.

const BOOKS_KEY = 'libraryms_books';
const LOANS_KEY = 'libraryms_loans';

// Load saved data. Start with an empty library on first use.
let books = JSON.parse(localStorage.getItem(BOOKS_KEY) || '[]');
let loans = JSON.parse(localStorage.getItem(LOANS_KEY) || '[]');

const bookForm = document.getElementById('bookForm');
const addBookPanel = document.getElementById('addBookPanel');

// Save data after any change.
function saveData() {
    localStorage.setItem(BOOKS_KEY, JSON.stringify(books));
    localStorage.setItem(LOANS_KEY, JSON.stringify(loans));
}

// Count how many copies of a book are currently borrowed.
function borrowedCount(bookId) {
    return loans.filter(loan => loan.bookId === bookId && !loan.returnedOn).length;
}

function availableCount(book) {
    return book.quantity - borrowedCount(book.id);
}

// Create safe text elements instead of inserting user input as HTML.
function makeCell(row, value) {
    const cell = row.insertCell();
    cell.textContent = value;
    return cell;
}

function makeButton(label, className, onClick, disabled = false) {
    const button = document.createElement('button');
    button.textContent = label;
    button.className = 'btn ' + className;
    button.disabled = disabled;
    button.addEventListener('click', onClick);
    return button;
}


// ======================================
// 1. UPDATE DASHBOARD AND TABLES
// ======================================

function render() {
    document.getElementById('totalBooks').textContent =
        books.reduce((sum, book) => sum + book.quantity, 0);

    document.getElementById('borrowedBooks').textContent =
        loans.filter(loan => !loan.returnedOn).length;

    document.getElementById('availableBooks').textContent =
        books.reduce((sum, book) => sum + availableCount(book), 0);

    document.getElementById('totalTitles').textContent = books.length;

    renderBooks();
    renderLoans();
}


// ======================================
// 2. DISPLAY BOOKS + CATEGORY FILTER
// ======================================

function renderBooks() {

    const tbody = document.getElementById('bookTable');
    tbody.replaceChildren();

    // Get search text
    const search = document.getElementById('searchInput')
        .value.trim().toLowerCase();

    // Get selected category
    const category = document.getElementById('searchCategory').value;

    // Filter books by title, author and category
    const matchingBooks = books.filter(book => {

        const matchesSearch =
            (book.title + ' ' + book.author)
                .toLowerCase()
                .includes(search);

        const matchesCategory =
            category === '' || book.category === category;

        return matchesSearch && matchesCategory;

    });

    // Display matching books
    matchingBooks.forEach(book => {

        const row = tbody.insertRow();

        const nameCell = row.insertCell();

        const title = document.createElement('span');
        title.className = 'book-name';
        title.textContent = book.title;

        const author = document.createElement('span');
        author.className = 'book-author';
        author.textContent = 'by ' + book.author;

        nameCell.append(title, author);

        makeCell(row, book.category);
        makeCell(row, book.quantity);
        makeCell(row, availableCount(book));

        const actions = row.insertCell();
        actions.className = 'actions';

        actions.append(
            makeButton(
                'Borrow',
                'btn-light',
                () => borrowBook(book.id),
                availableCount(book) === 0
            ),

            makeButton(
                'Remove',
                'btn-danger',
                () => removeBook(book.id),
                borrowedCount(book.id) > 0
            )
        );

    });

    // Show message when no matching books exist
    document.getElementById('emptyBooks')
        .classList.toggle('hidden', matchingBooks.length > 0);
}


// ======================================
// 3. DISPLAY LENDING RECORDS + BORROWER SEARCH
// ======================================

function renderLoans() {

    const tbody = document.getElementById('lendingTable');
    tbody.replaceChildren();

    // Get borrower search text
    const search = document.getElementById('borrowerSearch')
        .value.trim().toLowerCase();

    // Filter lending records by borrower name
    const matchingLoans = loans.filter(loan =>
        loan.borrower.toLowerCase().includes(search)
    );

    // Display matching records
    [...matchingLoans].reverse().forEach(loan => {

        const row = tbody.insertRow();

        makeCell(row, loan.bookTitle);
        makeCell(row, loan.borrower);
        makeCell(row, loan.borrowedOn);
        makeCell(row, loan.returnedOn || '—');

        const status = row.insertCell();

        if (loan.returnedOn) {

            const badge = document.createElement('span');
            badge.className = 'badge badge-returned';
            badge.textContent = 'Returned';

            status.append(badge);

        } else {

            status.append(
                makeButton(
                    'Return Book',
                    'btn-light',
                    () => returnBook(loan.id)
                )
            );

        }

    });

    // Show message when no matching records exist
    document.getElementById('emptyLending')
        .classList.toggle('hidden', matchingLoans.length > 0);

    // Display search information
    const info = document.getElementById('borrowerSearchInfo');

    if (search !== '') {

        info.classList.remove('hidden');

        if (matchingLoans.length > 0) {

            info.textContent =
                matchingLoans.length +
                ' lending record(s) found for "' +
                document.getElementById('borrowerSearch').value.trim() +
                '"';

        } else {

            info.textContent =
                'No lending records found for "' +
                document.getElementById('borrowerSearch').value.trim() +
                '"';

        }

    } else {

        info.classList.add('hidden');

    }

}


// ======================================
// 4. ADD NEW BOOK
// ======================================

bookForm.addEventListener('submit', event => {

    event.preventDefault();

    const title = document.getElementById('bookTitle').value.trim();
    const author = document.getElementById('bookAuthor').value.trim();
    const category = document.getElementById('bookCategory').value;

    const quantity = Number(
        document.getElementById('bookQuantity').value
    );

    // Validate inputs
    if (
        !title ||
        !author ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 999
    ) {

        alert('Enter a title, author and quantity between 1 and 999.');
        return;

    }

    // Check whether the book already exists
    const existing = books.find(book =>
        book.title.toLowerCase() === title.toLowerCase() &&
        book.author.toLowerCase() === author.toLowerCase()
    );

    if (existing) {

        // Increase quantity if book already exists
        existing.quantity += quantity;

    } else {

        // Add a new book
        books.push({
            id: crypto.randomUUID(),
            title,
            author,
            category,
            quantity
        });

    }

    saveData();
    render();

    bookForm.reset();
    addBookPanel.classList.add('hidden');

});


// ======================================
// 5. BORROW BOOK
// ======================================

function borrowBook(bookId) {

    const book = books.find(item => item.id === bookId);

    if (!book || availableCount(book) < 1) return;

    const borrower = prompt('Enter the borrower name:');

    if (borrower === null) return;

    if (!borrower.trim()) {

        alert('Borrower name is required.');
        return;

    }

    // Add lending record
    loans.push({
        id: crypto.randomUUID(),
        bookId,
        bookTitle: book.title,
        borrower: borrower.trim(),
        borrowedOn: new Date().toLocaleDateString('en-CA'),
        returnedOn: null
    });

    saveData();
    render();

}


// ======================================
// 6. RETURN BOOK
// ======================================

function returnBook(loanId) {

    const loan = loans.find(item => item.id === loanId);

    if (!loan || loan.returnedOn) return;

    loan.returnedOn = new Date().toLocaleDateString('en-CA');

    saveData();
    render();

}


// ======================================
// 7. REMOVE BOOK
// ======================================

function removeBook(bookId) {

    if (borrowedCount(bookId) > 0) {

        alert('Return all borrowed copies before removing this book.');
        return;

    }

    if (!confirm('Remove this book from the collection?')) return;

    books = books.filter(book => book.id !== bookId);

    // Previous lending history remains available.
    saveData();
    render();

}


// ======================================
// 8. SHOW ADD BOOK FORM
// ======================================

document.getElementById('showAddForm')
    .addEventListener('click', () => {

        addBookPanel.classList.remove('hidden');

        document.getElementById('bookTitle').focus();

    });


// ======================================
// 9. CANCEL ADD BOOK
// ======================================

document.getElementById('cancelAdd')
    .addEventListener('click', () => {

        addBookPanel.classList.add('hidden');

    });


// ======================================
// 10. SEARCH BY TITLE OR AUTHOR
// ======================================

document.getElementById('searchInput')
    .addEventListener('input', renderBooks);


// ======================================
// 11. SEARCH BY CATEGORY
// ======================================

document.getElementById('searchCategory')
    .addEventListener('change', renderBooks);


// ======================================
// 12. SEARCH LENDING RECORDS BY BORROWER
// ======================================

// Search borrower while typing
document.getElementById('borrowerSearch')
    .addEventListener('input', renderLoans);

// Clear borrower search
document.getElementById('clearBorrowerSearch')
    .addEventListener('click', () => {

        document.getElementById('borrowerSearch').value = '';

        renderLoans();

    });


// ======================================
// 13. THEME SELECTION
// ======================================

// Get all theme buttons
const themeButtons = document.querySelectorAll('.theme-btn');

// Get saved theme from localStorage
const savedTheme = localStorage.getItem('libraryms_theme');

// Function to apply selected theme
function applyTheme(theme) {

    // Apply theme to the website
    document.documentElement.setAttribute('data-theme', theme);

    // Save selected theme
    localStorage.setItem('libraryms_theme', theme);

    // Highlight selected color circle
    themeButtons.forEach(button => {

        button.classList.toggle(
            'active',
            button.dataset.theme === theme
        );

    });

}

// Load saved theme when website opens
applyTheme(savedTheme || 'green');

// Listen for theme button clicks
themeButtons.forEach(button => {

    button.addEventListener('click', () => {

        const selectedTheme = button.dataset.theme;

        applyTheme(selectedTheme);

    });

});


// ======================================
// 14. LOAD WEBSITE
// ======================================

render();