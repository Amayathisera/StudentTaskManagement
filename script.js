
let books = JSON.parse(localStorage.getItem("books")) || [];
let lendingRecords = JSON.parse(localStorage.getItem("lendingRecords")) || [];
function saveData() {
    localStorage.setItem("books", JSON.stringify(books));
    localStorage.setItem(
        "lendingRecords",
        JSON.stringify(lendingRecords)
    );
}

document.getElementById("bookForm").addEventListener("submit", function(event) {
    event.preventDefault();
    let title = document.getElementById("bookTitle").value.trim();
    let author = document.getElementById("bookAuthor").value.trim();
    let category = document.getElementById("bookCategory").value;
    let quantity = Number(
        document.getElementById("bookQuantity").value
    );
    if (title === "" || author === "" || category === "" ||
        !Number.isInteger(quantity) || quantity < 1) {
        alert("Please enter valid book details.");
        return;

    }
    let newBook = {
        id: Date.now(),
        title: title,
        author: author,
        category: category,
        quantity: quantity,
        available: quantity
    };
    books.push(newBook);
    saveData();
    displayBooks();
    updateDashboard();
    document.getElementById("bookForm").reset();
    alert("Book added successfully!");

});

function displayBooks() {
    let tableBody = document.getElementById("bookTableBody");
    let searchText = document.getElementById("searchBook")
        .value.toLowerCase();
    // Clear existing table
    tableBody.innerHTML = "";
    // Filter books based on search
    let filteredBooks = books.filter(function(book) {
        return (
            book.title.toLowerCase().includes(searchText) ||
            book.author.toLowerCase().includes(searchText)
        );

    });

    if (filteredBooks.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;">
                    No books found.
                </td>
            </tr>
        `;

        return;
    }

    // Display each book
    filteredBooks.forEach(function(book) {

        let row = document.createElement("tr");

        // Safely display user-entered text
        let titleCell = document.createElement("td");
        titleCell.textContent = book.title;

        let authorCell = document.createElement("td");
        authorCell.textContent = book.author;

        let categoryCell = document.createElement("td");
        categoryCell.textContent = book.category;

        let quantityCell = document.createElement("td");
        quantityCell.textContent = book.quantity;

        let availableCell = document.createElement("td");
        availableCell.textContent = book.available;

        let actionCell = document.createElement("td");

        // Borrow button
        let borrowButton = document.createElement("button");

        borrowButton.textContent = "Borrow";
        borrowButton.className = "btn btn-borrow";

        borrowButton.disabled = book.available === 0;

        borrowButton.addEventListener("click", function() {
            borrowBook(book.id);
        });

        // Remove button
        let removeButton = document.createElement("button");

        removeButton.textContent = "Remove";
        removeButton.className = "btn btn-remove";

        removeButton.addEventListener("click", function() {
            removeBook(book.id);
        });

        actionCell.appendChild(borrowButton);
        actionCell.appendChild(removeButton);

        row.appendChild(titleCell);
        row.appendChild(authorCell);
        row.appendChild(categoryCell);
        row.appendChild(quantityCell);
        row.appendChild(availableCell);
        row.appendChild(actionCell);

        tableBody.appendChild(row);

    });

}


// ======================================
// 5. SEARCH BOOKS
// ======================================

document.getElementById("searchBook").addEventListener("input", function() {

    displayBooks();

});


// ======================================
// 6. BORROW BOOK
// ======================================

function borrowBook(bookId) {

    // Find selected book
    let book = books.find(function(item) {
        return item.id === bookId;
    });

    if (!book) {
        alert("Book not found.");
        return;
    }

    // Check availability
    if (book.available <= 0) {

        alert("This book is currently unavailable.");
        return;

    }

    // Ask for borrower name
    let borrower = prompt("Enter borrower name:");

    if (borrower === null) {
        return;
    }

    borrower = borrower.trim();

    if (borrower === "") {

        alert("Borrower name is required.");
        return;

    }

    // Reduce available quantity
    book.available--;

    // Create lending record
    let record = {

        id: Date.now(),

        bookId: book.id,

        bookTitle: book.title,

        borrower: borrower,

        borrowDate: new Date().toLocaleDateString(),

        status: "Borrowed"

    };

    lendingRecords.push(record);

    saveData();

    displayBooks();

    displayLendingRecords();

    updateDashboard();

    alert("Book borrowed successfully!");

}

function returnBook(recordId) {

    let record = lendingRecords.find(function(item) {
        return item.id === recordId;
    });

    if (!record || record.status === "Returned") {
        return;
    }

    let book = books.find(function(item) {
        return item.id === record.bookId;
    });

    if (!book) {
        alert("This book no longer exists.");
        return;
    }

    book.available++;

    record.status = "Returned";
    saveData();
    displayBooks();
    displayLendingRecords();
    updateDashboard();
    alert("Book returned successfully!");

}

function removeBook(bookId) {
    let book = books.find(function(item) {
        return item.id === bookId;
    });

    if (!book) {
        return;
    }

    if (book.available < book.quantity) {

        alert("Cannot remove a book while copies are borrowed.");
        return;
    }

    let confirmation = confirm(
        "Are you sure you want to remove this book?"
    );

    if (confirmation) {
        books = books.filter(function(item) {
            return item.id !== bookId;
        });
        saveData();
        displayBooks();
        updateDashboard();
        alert("Book removed successfully!");

    }

}

function displayLendingRecords() {
    let tableBody = document.getElementById("lendingTableBody");
    tableBody.innerHTML = "";
    if (lendingRecords.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:center;">
                    No lending records available.
                </td>
            </tr>
        `;
        return;

    }

    lendingRecords.forEach(function(record) {
        let row = document.createElement("tr");
        let bookCell = document.createElement("td");
        bookCell.textContent = record.bookTitle;
        let borrowerCell = document.createElement("td");
        borrowerCell.textContent = record.borrower;
        let dateCell = document.createElement("td");
        dateCell.textContent = record.borrowDate;
        let statusCell = document.createElement("td");
        let statusLabel = document.createElement("span");
        statusLabel.textContent = record.status;
        if (record.status === "Borrowed") {
            statusLabel.className = "status status-borrowed";
        } else {
            statusLabel.className = "status status-returned";
        }
        statusCell.appendChild(statusLabel);
        let actionCell = document.createElement("td");
        if (record.status === "Borrowed") {
            let returnButton = document.createElement("button");
            returnButton.textContent = "Return";
            returnButton.className = "btn btn-return";
            returnButton.addEventListener("click", function() {
                returnBook(record.id);
            });
            actionCell.appendChild(returnButton);
        } else {
            actionCell.textContent = "Completed";

        }
        row.appendChild(bookCell);
        row.appendChild(borrowerCell);
        row.appendChild(dateCell);
        row.appendChild(statusCell);
        row.appendChild(actionCell);
        tableBody.appendChild(row);

    });

}

function updateDashboard() {

    let total = 0;

    let available = 0;

    books.forEach(function(book) {

        total += book.quantity;

        available += book.available;

    });

    // Calculate borrowed books
    let borrowed = total - available;

    // Display results
    document.getElementById("totalBooks").textContent = total;

    document.getElementById("availableBooks").textContent = available;

    document.getElementById("borrowedBooks").textContent = borrowed;

}

let navLinks = document.querySelectorAll(".nav-link");
navLinks.forEach(function(link) {

    link.addEventListener("click", function() {

        navLinks.forEach(function(item) {
            item.classList.remove("active");
        });

        this.classList.add("active");

    });

});

displayBooks();
displayLendingRecords();
updateDashboard();