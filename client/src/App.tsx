
import { useEffect, useState } from 'react';
import axios from 'axios';
import { z } from 'zod';
import './App.css';

type Book = {
  id: number;
  title: string;
  genre: string;
  published_year: number;
  author_id: number | null;
  Author: { name: string } | null;
};

type Author = {
  id: number;
  name: string;
};

type BooksResponse = {
  page: number;
  limit: number;
  total: number;
  data: Book[];
};

const bookSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  genre: z.string().trim().min(1, 'Genre is required'),
  published_year: z.number().int('Year must be a whole number'),
  author_id: z.number().int().positive().optional(),
});

function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('');
  const [year, setYear] = useState('');
  const [authorId, setAuthorId] = useState('');
  const [editingBookId, setEditingBookId] = useState<number | null>(null);

  const fetchData = async () => {
    try {
      const [booksResponse, authorsResponse] = await Promise.all([
        axios.get<BooksResponse>('http://localhost:3000/books'),
        axios.get<Author[]>('http://localhost:3000/authors'),
      ]);

      setBooks(booksResponse.data.data);
      setTotal(booksResponse.data.total);
      setAuthors(authorsResponse.data);
      setError('');
    } catch {
      setError('Could not load library data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resetForm = () => {
    setTitle('');
    setGenre('');
    setYear('');
    setAuthorId('');
    setEditingBookId(null);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');

    const result = bookSchema.safeParse({
      title,
      genre,
      published_year: Number(year),
      ...(authorId ? { author_id: Number(authorId) } : {}),
    });

    if (!result.success) {
      setMessage(result.error.issues.map((issue) => issue.message).join(', '));
      return;
    }

    try {
      if (editingBookId !== null) {
        await axios.put(`http://localhost:3000/books/${editingBookId}`, {
          ...result.data,
          author_id: authorId ? Number(authorId) : null,
        });
        setMessage('Book updated successfully.');
      } else {
        await axios.post('http://localhost:3000/books', result.data);
        setMessage('Book added successfully.');
      }

      resetForm();
      await fetchData();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setMessage(error.response?.data?.error || 'Could not save book.');
      } else {
        setMessage('Could not save book.');
      }
    }
  };

  const handleEdit = (book: Book) => {
    setEditingBookId(book.id);
    setTitle(book.title);
    setGenre(book.genre);
    setYear(String(book.published_year));
    setAuthorId(book.author_id ? String(book.author_id) : '');
    setMessage('');
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this book?')) {
      return;
    }

    try {
      await axios.delete(`http://localhost:3000/books/${id}`);
      setMessage('Book deleted successfully.');
      await fetchData();
    } catch {
      setMessage('Could not delete book.');
    }
  };

  return (
    <main>
      <h1>Library</h1>

      {loading && <p>Loading...</p>}
      {error && <p>{error}</p>}

      {!loading && !error && (
        <>
          <section>
            <h2>{total} books in the library</h2>
            <ul>
              {books.map((book) => (
                <li key={book.id}>
                  <strong>{book.title}</strong>
                  {' by '}{book.Author?.name ?? 'Unknown author'}
                  {' ('}{book.published_year}{')'}
                  {' — '}{book.genre}
                  {' '}
                  <button type="button" onClick={() => handleEdit(book)}>
                    Edit
                  </button>
                  {' '}
                  <button type="button" onClick={() => handleDelete(book.id)}>
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2>Authors</h2>
            <ul>
              {authors.map((author) => (
                <li key={author.id}>{author.name}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2>{editingBookId !== null ? 'Edit book' : 'Add a book'}</h2>

            <form onSubmit={handleSubmit}>
              <div>
                <label htmlFor="title">Title</label>
                <input
                  id="title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </div>

              <div>
                <label htmlFor="genre">Genre</label>
                <input
                  id="genre"
                  value={genre}
                  onChange={(event) => setGenre(event.target.value)}
                />
              </div>

              <div>
                <label htmlFor="year">Published year</label>
                <input
                  id="year"
                  type="number"
                  value={year}
                  onChange={(event) => setYear(event.target.value)}
                />
              </div>

              <div>
                <label htmlFor="author">Author</label>
                <select
                  id="author"
                  value={authorId}
                  onChange={(event) => setAuthorId(event.target.value)}
                >
                  <option value="">No author</option>
                  {authors.map((author) => (
                    <option key={author.id} value={author.id}>
                      {author.name}
                    </option>
                  ))}
                </select>
              </div>

              <button type="submit">
                {editingBookId !== null ? 'Save changes' : 'Add book'}
              </button>

              {editingBookId !== null && (
                <button type="button" onClick={resetForm}>
                  Cancel
                </button>
              )}
            </form>
          </section>

          {message && <p>{message}</p>}
        </>
      )}
    </main>
  );
}

export default App;
