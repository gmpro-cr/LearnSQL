// lessons.js — course content for SQLQuest.
//
// Each stage: { id, tier, title, summary, body (HTML), seed (SQL), exercises[] }
// Each exercise: { id, title, prompt, starter, solution, xp,
//                  check?, checkColumnNames?, ordered?, explain?,
//                  planMustNotMatch?, planHint? }
//
// `solution` is the reference answer. It is never string-compared against the learner's
// query — it is executed, and its result set is what the learner's result is compared to.
// `check` turns an exercise into a mutation exercise: the learner's statement is judged by
// running `check` against the resulting database state.

/* ------------------------------------------------------------------ datasets */

// Tier I: a small independent bookshop. One table, so nothing distracts from clauses.
const SEED_BOOKSHOP = `
create table books (
  id        serial primary key,
  title     text not null,
  author    text not null,
  genre     text not null,
  price     numeric(6,2) not null,
  stock     int not null,
  year      int,
  rating    numeric(2,1)
);

insert into books (title, author, genre, price, stock, year, rating) values
  ('The Bell Jar',            'Sylvia Plath',       'Fiction',   399.00, 12, 1963, 4.2),
  ('Dune',                    'Frank Herbert',      'Sci-Fi',    650.00,  4, 1965, 4.6),
  ('Ubik',                    'Philip K. Dick',     'Sci-Fi',    350.00,  0, 1969, 4.0),
  ('Solaris',                 'Stanislaw Lem',      'Sci-Fi',    275.25,  7, 1961, 4.1),
  ('Emma',                    'Jane Austen',        'Classic',   299.50, 20, 1815, 4.3),
  ('Persuasion',              'Jane Austen',        'Classic',   285.00,  9, 1817, 4.4),
  ('Beloved',                 'Toni Morrison',      'Fiction',   475.00,  6, 1987, 4.5),
  ('The Overstory',           'Richard Powers',     'Fiction',   599.00, 15, 2018, 4.1),
  ('A Fine Balance',          'Rohinton Mistry',    'Fiction',   450.00, 11, 1995, 4.7),
  ('Midnight''s Children',    'Salman Rushdie',     'Fiction',   525.00,  3, 1981, 4.2),
  ('The God of Small Things', 'Arundhati Roy',      'Fiction',   410.00,  8, 1997, 4.3),
  ('Train to Pakistan',       'Khushwant Singh',    'Classic',   225.00, 14, 1956, 4.0),
  ('A Suitable Boy',          'Vikram Seth',        'Fiction',   750.00,  2, 1993, 4.4),
  ('The White Tiger',         'Aravind Adiga',      'Fiction',   330.00,  0, 2008, 3.9),
  ('Interpreter of Maladies', 'Jhumpa Lahiri',      'Fiction',   365.00, 10, 1999, 4.2),
  ('Foundation',              'Isaac Asimov',       'Sci-Fi',    340.00,  5, 1951, 4.3),
  ('Never Let Me Go',         'Kazuo Ishiguro',     'Fiction',   420.00,  7, 2005, 4.1),
  ('Sea of Poppies',          'Amitav Ghosh',       'Fiction',   480.00,  6, 2008, 4.0),
  ('The Waste Land',          'T. S. Eliot',        'Poetry',    180.00,  0, 1922, 4.2),
  ('Gitanjali',               'Rabindranath Tagore','Poetry',    195.00, 18, 1910, 4.5);
`;

// Tier I stage 4 needs genuine NULLs, so a variant with missing data.
const SEED_BOOKSHOP_NULLS = SEED_BOOKSHOP + `
insert into books (title, author, genre, price, stock, year, rating) values
  ('Unnamed Manuscript', 'Anonymous',    'Fiction', 150.00, 1, null, null),
  ('Collected Fragments','Anonymous',    'Poetry',  210.00, 4, 1954, null),
  ('The Lost Notebook',  'Unknown Hand', 'Classic', 260.00, 2, null, 3.8);
`;

// Tier II: a music streaming service. Several related tables, so joins have a reason.
const SEED_MUSIC = `
create table artists (
  id      serial primary key,
  name    text not null,
  country text
);

create table albums (
  id        serial primary key,
  artist_id int references artists(id),
  title     text not null,
  year      int not null
);

create table tracks (
  id           serial primary key,
  album_id     int references albums(id),
  title        text not null,
  seconds      int not null,
  is_single    boolean not null default false
);

create table plays (
  id         serial primary key,
  track_id   int references tracks(id),
  listener   text not null,
  played_at  timestamp not null
);

insert into artists (name, country) values
  ('Nucleya',        'India'),
  ('Prateek Kuhad',  'India'),
  ('Khruangbin',     'USA'),
  ('Bonobo',         'UK'),
  ('Hiatus Kaiyote', 'Australia'),
  ('Sigur Ros',      'Iceland'),
  ('Anoushka Shankar', 'India');

insert into albums (artist_id, title, year) values
  (1, 'Bass Rani',        2015),
  (1, 'Raja Baja',        2016),
  (2, 'cold/mess',        2018),
  (2, 'The Way That Lovers Do', 2021),
  (3, 'Con Todo El Mundo', 2018),
  (3, 'Mordechai',        2020),
  (4, 'Migration',        2017),
  (4, 'Fragments',        2022),
  (5, 'Choose Your Weapon', 2015),
  (7, 'Traces of You',    2013);

insert into tracks (album_id, title, seconds, is_single) values
  (1, 'Aaja',              212, true),
  (1, 'Bhayanak Atma',     195, false),
  (1, 'Street Boy',        240, false),
  (2, 'Laung Gawacha',     228, true),
  (2, 'Chatpati',          186, false),
  (3, 'cold/mess',         292, true),
  (3, 'Cold/Mess Reprise', 141, false),
  (4, 'Favourite Peon',    203, false),
  (4, 'Just A Word',       219, true),
  (5, 'Maria Tambien',     265, true),
  (5, 'August 10',         238, false),
  (6, 'Time (You and I)',  345, true),
  (6, 'Pelota',            193, false),
  (7, 'Kerala',            268, true),
  (7, 'Bambro Koyo Ganda', 301, false),
  (8, 'Rosewood',          254, false),
  (8, 'Otomo',             289, true),
  (9, 'Breathing Underwater', 341, true),
  (9, 'Molasses',          402, false),
  (10, 'Traces of You',    287, true),
  (10, 'Lasya',            256, false);

insert into plays (track_id, listener, played_at) values
  (1, 'asha',   '2026-05-01 09:12'), (1, 'ravi', '2026-05-01 10:04'),
  (1, 'meera',  '2026-05-02 18:30'), (2, 'asha', '2026-05-02 19:00'),
  (4, 'ravi',   '2026-05-03 08:15'), (6, 'meera','2026-05-03 21:45'),
  (6, 'asha',   '2026-05-04 07:30'), (6, 'ravi', '2026-05-04 22:10'),
  (6, 'dev',    '2026-05-05 12:00'), (9, 'meera','2026-05-05 13:20'),
  (10, 'dev',   '2026-05-06 17:40'), (12, 'asha','2026-05-06 20:05'),
  (12, 'ravi',  '2026-05-07 09:55'), (14, 'meera','2026-05-07 11:30'),
  (14, 'dev',   '2026-05-08 16:25'), (18, 'asha','2026-05-08 23:00'),
  (20, 'ravi',  '2026-05-09 07:05'), (20, 'meera','2026-05-09 19:15'),
  (3, 'dev',    '2026-05-10 14:50'), (11, 'asha','2026-05-10 15:35');
`;

// Tier III: an org chart, because recursion needs something genuinely hierarchical.
const SEED_ORG = SEED_MUSIC + `
create table staff (
  id         serial primary key,
  name       text not null,
  role       text not null,
  manager_id int references staff(id),
  salary     int not null
);

insert into staff (name, role, manager_id, salary) values
  ('Radha Iyer',    'Head of Music',      null, 3200000),
  ('Sam Okafor',    'Editorial Lead',        1, 2100000),
  ('Nina Kapoor',   'Curation Lead',         1, 2050000),
  ('Tomas Lind',    'Editor',                2, 1400000),
  ('Priya Nair',    'Editor',                2, 1380000),
  ('Wei Chen',      'Curator',               3, 1350000),
  ('Aisha Bello',   'Curator',               3, 1420000),
  ('Jonas Weber',   'Junior Curator',        7,  890000),
  ('Leila Haddad',  'Junior Editor',         4,  870000),
  ('Marco Rossi',   'Junior Editor',         4,  850000);
`;

// Tier IV: a small shop. Writing data needs a table you are allowed to damage.
const SEED_SHOP = `
create table customers (
  id      serial primary key,
  name    text not null,
  email   text not null unique,
  city    text,
  joined  date not null default current_date
);

create table orders (
  id          serial primary key,
  customer_id int not null references customers(id),
  placed_on   date not null,
  status      text not null default 'pending',
  total       numeric(8,2) not null
);

insert into customers (name, email, city, joined) values
  ('Asha Menon',    'asha@example.com',  'Pune',      '2025-02-11'),
  ('Ravi Deshmukh', 'ravi@example.com',  'Mumbai',    '2025-03-04'),
  ('Meera Joshi',   'meera@example.com', 'Pune',      '2025-06-19'),
  ('Dev Sharma',    'dev@example.com',   'Bengaluru', '2026-01-08'),
  ('Farah Khan',    'farah@example.com', null,        '2026-04-22');

insert into orders (customer_id, placed_on, status, total) values
  (1, '2026-01-15', 'shipped',   1250.00),
  (1, '2026-02-20', 'shipped',    899.50),
  (2, '2026-02-02', 'cancelled',  450.00),
  (2, '2026-03-11', 'shipped',   2300.75),
  (3, '2026-03-28', 'pending',    640.00),
  (3, '2026-04-30', 'shipped',   1180.25),
  (4, '2026-05-05', 'pending',   3400.00),
  (1, '2026-05-19', 'pending',    275.00);
`;

// Tier V: a sales ledger. Window functions need ordered data with real groups in it.
const SEED_SALES = `
create table sales (
  id       serial primary key,
  region   text not null,
  rep      text not null,
  sold_on  date not null,
  amount   numeric(8,2) not null
);

insert into sales (region, rep, sold_on, amount) values
  ('West',  'Asha',  '2026-01-05',  4200.00),
  ('West',  'Asha',  '2026-01-19',  3100.00),
  ('West',  'Ravi',  '2026-01-11',  5600.00),
  ('West',  'Ravi',  '2026-02-08',  2900.00),
  ('West',  'Asha',  '2026-02-14',  6100.00),
  ('North', 'Meera', '2026-01-07',  3800.00),
  ('North', 'Meera', '2026-02-02',  4700.00),
  ('North', 'Dev',   '2026-01-22',  2500.00),
  ('North', 'Dev',   '2026-02-17',  5200.00),
  ('North', 'Meera', '2026-03-03',  3300.00),
  ('South', 'Farah', '2026-01-14',  7100.00),
  ('South', 'Farah', '2026-02-21',  4400.00),
  ('South', 'Omar',  '2026-01-28',  3600.00),
  ('South', 'Omar',  '2026-03-09',  5900.00),
  ('South', 'Farah', '2026-03-15',  2800.00),
  ('East',  'Nita',  '2026-01-30',  4900.00),
  ('East',  'Nita',  '2026-02-26',  5300.00),
  ('East',  'Kiran', '2026-03-01',  3200.00),
  ('East',  'Kiran', '2026-03-22',  6400.00),
  ('East',  'Nita',  '2026-03-28',  4100.00);
`;

// Tier V stages 23-26 need semi-structured and text-heavy data.
const SEED_DOCS = `
create table profiles (
  id       serial primary key,
  handle   text not null,
  data     jsonb not null,
  tags     text[] not null default '{}',
  bio      text
);

insert into profiles (handle, data, tags, bio) values
  ('asha',  '{"city":"Pune","plan":"pro","langs":["hi","en"],"usage":{"queries":420,"seats":3}}',
            '{sql,analytics,python}',
            'Data analyst working on retail pricing and demand forecasting.'),
  ('ravi',  '{"city":"Mumbai","plan":"free","langs":["mr","en"],"usage":{"queries":75,"seats":1}}',
            '{sql,reporting}',
            'Finance reporting lead. Builds dashboards for monthly close.'),
  ('meera', '{"city":"Pune","plan":"pro","langs":["en"],"usage":{"queries":980,"seats":8}}',
            '{sql,engineering,postgres}',
            'Backend engineer. Spends most days tuning Postgres queries.'),
  ('dev',   '{"city":"Bengaluru","plan":"team","langs":["kn","en"],"usage":{"queries":310,"seats":5}}',
            '{python,ml}',
            'Machine learning engineer working on recommendation systems.'),
  ('farah', '{"city":"Delhi","plan":"free","langs":["ur","en","hi"],"usage":{"queries":40,"seats":1}}',
            '{design}',
            'Product designer. Writes the occasional query to check funnels.');
`;

// Tier VI: enough rows that the planner makes real choices. 'purchase' is deliberately
// rare so an index scan genuinely wins over a sequential scan.
const SEED_EVENTS = `
create table events (
  id       serial primary key,
  kind     text not null,
  user_id  int not null,
  at       timestamp not null,
  payload  jsonb not null default '{}'
);

insert into events (kind, user_id, at, payload)
select
  case when g % 500 = 0 then 'purchase'
       when g % 7 = 0 then 'click'
       else 'view' end,
  (g % 400) + 1,
  timestamp '2026-01-01 00:00' + (g || ' minutes')::interval,
  jsonb_build_object('n', g)
from generate_series(1, 20000) g;

create index events_kind_idx on events (kind);
analyze events;
`;

// Tier VI stage 33 works on a clean session log for the analytics patterns.
const SEED_SESSIONS = `
create table hits (
  id       serial primary key,
  user_id  int not null,
  step     text not null,
  at       timestamp not null
);

insert into hits (user_id, step, at) values
  (1, 'landing', '2026-05-01 09:00'), (1, 'signup',  '2026-05-01 09:04'),
  (1, 'trial',   '2026-05-01 09:20'), (1, 'paid',    '2026-05-03 11:00'),
  (2, 'landing', '2026-05-01 10:00'), (2, 'signup',  '2026-05-01 10:12'),
  (3, 'landing', '2026-05-02 08:30'),
  (4, 'landing', '2026-05-02 14:00'), (4, 'signup',  '2026-05-02 14:03'),
  (4, 'trial',   '2026-05-02 14:40'),
  (5, 'landing', '2026-05-03 07:15'), (5, 'signup',  '2026-05-03 07:22'),
  (5, 'trial',   '2026-05-03 07:55'), (5, 'paid',    '2026-05-09 16:30'),
  (6, 'landing', '2026-05-04 12:00'),
  (1, 'landing', '2026-05-10 09:00'), (1, 'landing', '2026-05-10 09:02'),
  (1, 'landing', '2026-05-10 09:50'), (1, 'landing', '2026-05-10 11:30'),
  (2, 'landing', '2026-05-11 15:00'), (2, 'landing', '2026-05-11 15:20');

create table streaks (
  id   serial primary key,
  n    int not null
);
insert into streaks (n) values (1),(2),(3),(7),(8),(11),(12),(13),(14),(20);
`;

/* ------------------------------------------------------------------ stages */

const STAGES = [

/* ============================== TIER I ============================== */

{
  id: 'select',
  tier: 'Foundations',
  title: 'Tables and SELECT',
  summary: 'A database keeps data in tables. SQL is how you ask a table for some of it.',
  seed: SEED_BOOKSHOP,
  body: `
    <p>A <strong>table</strong> is a grid. Each row is one thing. Each column is one fact about that thing. The bookshop table below has one row per book, and columns for its title, author, price and so on.</p>
    <p>To read from a table you write a <code>SELECT</code> statement. It has two parts: which columns you want, and which table they come from.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title, price from books;</code></pre>
    </div>

    <p>Read it as a sentence: <em>select the title and price columns, from the books table</em>. The order you list the columns is the order they come back in.</p>

    <h3>Getting every column</h3>
    <p>Writing out every column name is tedious, so <code>*</code> is shorthand for "all of them".</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select * from books;</code></pre>
    </div>

    <div class="note"><strong>A habit worth forming:</strong> use <code>*</code> while exploring, but name your columns in anything you keep. If someone adds a column later, <code>*</code> quietly changes what your query returns.</div>

    <h3>Renaming a column</h3>
    <p><code>AS</code> gives a column a different name in the result. The table itself does not change.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title as book, price as rupees from books;</code></pre>
    </div>

    <p>The semicolon at the end marks where the statement stops. On this page you can leave it off, but most tools want it.</p>
  `,
  exercises: [
    {
      id: 'select-1',
      title: 'Your first query',
      prompt: 'Get the <code>title</code> column from the <code>books</code> table.',
      starter: 'select ',
      solution: 'select title from books',
      xp: 10,
      explain: 'That is the whole shape of SQL reading: what you want, then where it lives.',
    },
    {
      id: 'select-2',
      title: 'Two columns, in order',
      prompt: 'Get <code>author</code> and <code>title</code>, in that order, from <code>books</code>.',
      starter: '',
      solution: 'select author, title from books',
      xp: 10,
      explain: 'Column order in the result follows the order you wrote them.',
    },
    {
      id: 'select-3',
      title: 'Everything',
      prompt: 'Get every column from <code>books</code> using the shorthand.',
      starter: '',
      solution: 'select * from books',
      xp: 10,
    },
    {
      id: 'select-4',
      title: 'Rename on the way out',
      prompt: 'Get <code>title</code> renamed to <code>book_name</code>, and <code>price</code> renamed to <code>rupees</code>.',
      starter: '',
      solution: 'select title as book_name, price as rupees from books',
      checkColumnNames: true,
      xp: 15,
      explain: 'Aliases only affect the result. The stored column names are untouched.',
    },
  ],
},

{
  id: 'where',
  tier: 'Foundations',
  title: 'Filtering with WHERE',
  summary: 'Most of the time you want some rows, not all of them. WHERE decides which.',
  seed: SEED_BOOKSHOP,
  body: `
    <p><code>WHERE</code> tests every row and keeps the ones where the test is true.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title, price from books where price &lt; 300;</code></pre>
    </div>

    <p>The usual comparisons all work: <code>=</code>, <code>&lt;&gt;</code> (not equal), <code>&lt;</code>, <code>&gt;</code>, <code>&lt;=</code>, <code>&gt;=</code>.</p>
    <p>Text goes in <strong>single quotes</strong>. Double quotes mean something else in Postgres — they refer to a column or table name — so <code>'Dune'</code> is a value and <code>"Dune"</code> would be an error here.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select * from books where genre = 'Sci-Fi';</code></pre>
    </div>

    <h3>Combining tests</h3>
    <p><code>AND</code> needs both sides true. <code>OR</code> needs either. <code>NOT</code> flips a test. When you mix <code>AND</code> and <code>OR</code>, use brackets — <code>AND</code> binds tighter, and the result is rarely what you meant without them.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title from books
where genre = 'Fiction' and price &lt; 400;</code></pre>
    </div>

    <h3>Three shorthands</h3>
    <ul>
      <li><code>BETWEEN 300 AND 500</code> — inclusive at both ends.</li>
      <li><code>IN ('Poetry', 'Classic')</code> — matches any value in the list.</li>
      <li><code>LIKE 'The %'</code> — pattern match, where <code>%</code> is any run of characters and <code>_</code> is exactly one. <code>ILIKE</code> is the same but ignores case.</li>
    </ul>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title from books
where genre in ('Poetry', 'Classic')
  and title ilike '%the%';</code></pre>
    </div>
  `,
  exercises: [
    {
      id: 'where-1',
      title: 'One condition',
      prompt: 'Get the <code>title</code> and <code>price</code> of books costing more than 500.',
      starter: '',
      solution: 'select title, price from books where price > 500',
      xp: 10,
    },
    {
      id: 'where-2',
      title: 'Matching text',
      prompt: 'Get every column for books whose <code>genre</code> is exactly <code>Poetry</code>.',
      starter: '',
      solution: "select * from books where genre = 'Poetry'",
      xp: 10,
      explain: 'Single quotes for values. Double quotes would look for a column called Poetry.',
    },
    {
      id: 'where-3',
      title: 'Two conditions',
      prompt: 'Get the <code>title</code> of Fiction books that are in stock (<code>stock</code> greater than 0).',
      starter: '',
      solution: "select title from books where genre = 'Fiction' and stock > 0",
      xp: 15,
    },
    {
      id: 'where-4',
      title: 'A range',
      prompt: 'Get <code>title</code> and <code>year</code> for books published from 1960 to 1999, inclusive.',
      starter: '',
      solution: 'select title, year from books where year between 1960 and 1999',
      xp: 15,
      explain: 'BETWEEN includes both endpoints, which trips people up on dates especially.',
    },
    {
      id: 'where-5',
      title: 'A list of options',
      prompt: 'Get the <code>title</code> and <code>genre</code> of books that are either <code>Sci-Fi</code> or <code>Classic</code>.',
      starter: '',
      solution: "select title, genre from books where genre in ('Sci-Fi', 'Classic')",
      xp: 15,
    },
    {
      id: 'where-6',
      title: 'Pattern matching',
      prompt: 'Get the <code>title</code> of every book whose title starts with the word <code>The</code> followed by a space.',
      starter: '',
      solution: "select title from books where title like 'The %'",
      xp: 20,
    },
  ],
},

{
  id: 'order-limit',
  tier: 'Foundations',
  title: 'ORDER BY, LIMIT and DISTINCT',
  summary: 'Rows come back in no guaranteed order. If order matters, you have to say so.',
  seed: SEED_BOOKSHOP,
  body: `
    <p>This is the single most common wrong assumption in SQL: that rows arrive in the order they were inserted. They do not. A table is a <em>set</em> of rows, and without <code>ORDER BY</code> the database may return them in whatever order is fastest.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title, price from books order by price desc;</code></pre>
    </div>

    <p><code>ASC</code> is smallest-first and is the default. <code>DESC</code> is largest-first. Sort by several columns by listing them — later columns break ties in earlier ones.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select author, title from books
order by author asc, title asc;</code></pre>
    </div>

    <h3>Taking only the first few</h3>
    <p><code>LIMIT</code> caps how many rows come back. <code>OFFSET</code> skips some first. Together they are how pagination works.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title, rating from books
order by rating desc
limit 5;</code></pre>
    </div>

    <div class="note"><strong>Always order before you limit.</strong> <code>LIMIT</code> without <code>ORDER BY</code> gives you five arbitrary rows, not the top five — and it may give different rows each run.</div>

    <h3>Removing duplicates</h3>
    <p><code>DISTINCT</code> collapses repeated rows into one. It applies to the whole row you selected, not to a single column.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select distinct genre from books;</code></pre>
    </div>
  `,
  exercises: [
    {
      id: 'order-1',
      title: 'Cheapest first',
      prompt: 'Get <code>title</code> and <code>price</code>, sorted by price from lowest to highest.',
      starter: '',
      solution: 'select title, price from books order by price asc',
      xp: 10,
    },
    {
      id: 'order-2',
      title: 'Two sort keys',
      prompt: 'Get <code>author</code> and <code>title</code>, sorted by author A→Z, and within each author by title A→Z.',
      starter: '',
      solution: 'select author, title from books order by author asc, title asc',
      xp: 15,
    },
    {
      id: 'order-3',
      title: 'Top five',
      prompt: 'Get the <code>title</code> and <code>rating</code> of the five highest-rated books, best first.',
      starter: '',
      solution: 'select title, rating from books order by rating desc limit 5',
      xp: 15,
      explain: 'Order first, then limit. The other way round is a different question entirely.',
    },
    {
      id: 'order-4',
      title: 'The distinct list',
      prompt: 'Get the list of genres in the shop, with no repeats.',
      starter: '',
      solution: 'select distinct genre from books',
      xp: 15,
    },
    {
      id: 'order-5',
      title: 'Skipping ahead',
      prompt: 'Get <code>title</code> and <code>price</code> for the second page of results: sorted by price highest first, skip the first 5 and take the next 5.',
      starter: '',
      solution: 'select title, price from books order by price desc limit 5 offset 5',
      xp: 20,
    },
  ],
},

{
  id: 'nulls',
  tier: 'Foundations',
  title: 'NULL and three-valued logic',
  summary: 'NULL means "we do not know". It is not zero, not an empty string, and it breaks the usual rules of comparison.',
  seed: SEED_BOOKSHOP_NULLS,
  body: `
    <p><code>NULL</code> is the absence of a value. A book with <code>year</code> set to <code>NULL</code> does not have an unknown publication year of zero — it has no recorded year at all.</p>
    <p>This one idea causes more quiet bugs than any other part of SQL, because comparisons involving <code>NULL</code> are neither true nor false. They are <strong>unknown</strong>, and <code>WHERE</code> only keeps rows where the test is <em>true</em>.</p>

    <div class="example">
      <p class="example-label">This returns nothing, ever</p>
      <pre><code>select * from books where year = null;</code></pre>
    </div>

    <p>Is an unknown year equal to an unknown year? Unknown. So the row is not kept. To test for absence you need <code>IS NULL</code> and <code>IS NOT NULL</code>.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title from books where year is null;</code></pre>
    </div>

    <h3>The trap in negation</h3>
    <p>A filter like <code>where rating &lt; 4</code> silently drops rows where <code>rating</code> is <code>NULL</code> — and so does <code>where rating &gt;= 4</code>. A row with no rating fails both. If you want it, you must ask for it:</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title from books
where rating &lt; 4 or rating is null;</code></pre>
    </div>

    <h3>Supplying a fallback</h3>
    <p><code>COALESCE</code> returns the first of its arguments that is not <code>NULL</code>. It is how you give missing data a display value.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title, coalesce(rating, 0) as rating from books;</code></pre>
    </div>

    <div class="note"><strong>Three books in this stage have missing data.</strong> The seed adds them on top of the usual twenty, so you can see the behaviour rather than take it on trust.</div>
  `,
  exercises: [
    {
      id: 'null-1',
      title: 'Finding the gaps',
      prompt: 'Get the <code>title</code> of every book with no recorded <code>year</code>.',
      starter: '',
      solution: 'select title from books where year is null',
      xp: 15,
      explain: 'IS NULL, never = NULL. Equality with an unknown is itself unknown.',
    },
    {
      id: 'null-2',
      title: 'Only the known',
      prompt: 'Get <code>title</code> and <code>rating</code> for books that do have a rating.',
      starter: '',
      solution: 'select title, rating from books where rating is not null',
      xp: 15,
    },
    {
      id: 'null-3',
      title: 'Including the unknown',
      prompt: 'Get the <code>title</code> of books rated below 4.2 <em>and also</em> books with no rating at all.',
      starter: '',
      solution: 'select title from books where rating < 4.2 or rating is null',
      xp: 20,
      explain: 'This is the bug that hides in most filters: NULL rows quietly vanish unless invited.',
    },
    {
      id: 'null-4',
      title: 'A stand-in value',
      prompt: 'Get <code>title</code> and the <code>rating</code>, but show <code>0</code> where the rating is missing. Name the second column <code>rating</code>.',
      starter: '',
      solution: 'select title, coalesce(rating, 0) as rating from books',
      checkColumnNames: true,
      xp: 20,
    },
  ],
},

{
  id: 'expressions',
  tier: 'Foundations',
  title: 'Expressions, CASE and functions',
  summary: 'A SELECT list can compute new values, not just repeat stored ones.',
  seed: SEED_BOOKSHOP,
  body: `
    <p>Anything you can calculate from a row can go in the <code>SELECT</code> list. Arithmetic works as expected:</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title, price, price * stock as stock_value from books;</code></pre>
    </div>

    <h3>Text functions</h3>
    <p><code>||</code> joins text together. <code>upper</code> and <code>lower</code> change case, <code>length</code> counts characters, <code>left</code> and <code>right</code> take a slice, and <code>trim</code> removes surrounding spaces.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title || ' by ' || author as label from books;</code></pre>
    </div>

    <div class="note"><strong>Careful:</strong> joining anything to <code>NULL</code> with <code>||</code> gives <code>NULL</code>. <code>concat()</code> treats <code>NULL</code> as empty instead, which is often what you want.</div>

    <h3>Number functions</h3>
    <p><code>round(value, places)</code>, <code>ceil</code>, <code>floor</code>, <code>abs</code>, and <code>%</code> for remainder.</p>

    <h3>Choosing per row with CASE</h3>
    <p><code>CASE</code> is SQL's if/else. It tries each <code>WHEN</code> in order and returns the first match; <code>ELSE</code> catches the rest. Without an <code>ELSE</code>, unmatched rows get <code>NULL</code>.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title,
       case
         when price &lt; 300 then 'budget'
         when price &lt; 500 then 'standard'
         else 'premium'
       end as tier
from books;</code></pre>
    </div>

    <p>Order matters: a book at 250 matches the first branch and never reaches the second.</p>
  `,
  exercises: [
    {
      id: 'expr-1',
      title: 'A calculated column',
      prompt: 'Get <code>title</code> and the value of the stock on hand (<code>price</code> times <code>stock</code>), naming the second column <code>stock_value</code>.',
      starter: '',
      solution: 'select title, price * stock as stock_value from books',
      checkColumnNames: true,
      xp: 15,
    },
    {
      id: 'expr-2',
      title: 'Joining text',
      prompt: 'Produce one column named <code>label</code> holding the title, then a space, then a dash, then a space, then the author. For example: <code>Dune - Frank Herbert</code>.',
      starter: '',
      solution: "select title || ' - ' || author as label from books",
      checkColumnNames: true,
      xp: 15,
    },
    {
      id: 'expr-3',
      title: 'Rounding',
      prompt: 'Get <code>title</code> and the price after a 12% discount, rounded to 2 decimal places, named <code>sale_price</code>.',
      starter: '',
      solution: 'select title, round(price * 0.88, 2) as sale_price from books',
      checkColumnNames: true,
      xp: 20,
    },
    {
      id: 'expr-4',
      title: 'Bucketing with CASE',
      prompt: 'Get <code>title</code> and a column named <code>tier</code>: <code>budget</code> when price is under 300, <code>standard</code> when under 500, and <code>premium</code> otherwise.',
      starter: '',
      solution: `select title,
       case
         when price < 300 then 'budget'
         when price < 500 then 'standard'
         else 'premium'
       end as tier
from books`,
      checkColumnNames: true,
      xp: 25,
      explain: 'CASE stops at the first match, so ordering the branches from narrowest to widest is what makes it work.',
    },
    {
      id: 'expr-5',
      title: 'A flag column',
      prompt: 'Get <code>title</code> and a column named <code>availability</code> that says <code>out of stock</code> when stock is 0 and <code>available</code> otherwise.',
      starter: '',
      solution: `select title,
       case when stock = 0 then 'out of stock' else 'available' end as availability
from books`,
      checkColumnNames: true,
      xp: 20,
    },
  ],
},

/* ============================== TIER II ============================== */

{
  id: 'aggregates',
  tier: 'Aggregation and joins',
  title: 'Counting and summarising',
  summary: 'Aggregate functions squash many rows into one number.',
  seed: SEED_BOOKSHOP_NULLS,
  body: `
    <p>So far every query returned one result row per table row. Aggregates break that: they take a whole column and return a single value.</p>
    <ul>
      <li><code>count(*)</code> — how many rows</li>
      <li><code>sum(col)</code>, <code>avg(col)</code> — total and mean</li>
      <li><code>min(col)</code>, <code>max(col)</code> — extremes</li>
    </ul>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select count(*) as books, avg(price) as mean_price from books;</code></pre>
    </div>

    <h3>count(*) versus count(column)</h3>
    <p>This distinction matters. <code>count(*)</code> counts rows. <code>count(rating)</code> counts rows where <code>rating</code> is not <code>NULL</code>. On this stage's data those numbers differ, because three books have no rating.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select count(*) as rows_total,
       count(rating) as rows_with_rating
from books;</code></pre>
    </div>

    <p>Every aggregate except <code>count(*)</code> ignores <code>NULL</code>. So <code>avg(rating)</code> is the average of the ratings that exist — it does not treat missing ratings as zero. That is usually right, but be sure it is what you meant.</p>

    <h3>Counting distinct values</h3>
    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select count(distinct author) as authors from books;</code></pre>
    </div>

    <p>Aggregates can be filtered like anything else — the <code>WHERE</code> runs first, then the aggregate is computed over what survives.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select sum(stock) as sci_fi_copies
from books
where genre = 'Sci-Fi';</code></pre>
    </div>
  `,
  exercises: [
    {
      id: 'agg-1',
      title: 'How many',
      prompt: 'Count all the rows in <code>books</code>. Name the column <code>total</code>.',
      starter: '',
      solution: 'select count(*) as total from books',
      checkColumnNames: true,
      xp: 10,
    },
    {
      id: 'agg-2',
      title: 'Rows versus values',
      prompt: 'Return two columns: <code>rows_total</code> counting every row, and <code>rows_with_rating</code> counting only rows that have a rating.',
      starter: '',
      solution: 'select count(*) as rows_total, count(rating) as rows_with_rating from books',
      checkColumnNames: true,
      xp: 20,
      explain: 'count(column) skips NULLs. That gap between the two numbers is your missing data.',
    },
    {
      id: 'agg-3',
      title: 'The extremes',
      prompt: 'Return the cheapest and dearest price as <code>cheapest</code> and <code>dearest</code>.',
      starter: '',
      solution: 'select min(price) as cheapest, max(price) as dearest from books',
      checkColumnNames: true,
      xp: 15,
    },
    {
      id: 'agg-4',
      title: 'Distinct count',
      prompt: 'Count how many different authors are in the shop. Name it <code>authors</code>.',
      starter: '',
      solution: 'select count(distinct author) as authors from books',
      checkColumnNames: true,
      xp: 15,
    },
    {
      id: 'agg-5',
      title: 'Aggregate over a filter',
      prompt: 'Find the total number of copies in stock across Fiction books only. Name it <code>fiction_copies</code>.',
      starter: '',
      solution: "select sum(stock) as fiction_copies from books where genre = 'Fiction'",
      checkColumnNames: true,
      xp: 20,
    },
  ],
},

{
  id: 'group-by',
  tier: 'Aggregation and joins',
  title: 'GROUP BY and HAVING',
  summary: 'Aggregate per category instead of over the whole table.',
  seed: SEED_BOOKSHOP,
  body: `
    <p><code>GROUP BY</code> splits the rows into piles, then runs the aggregate once per pile.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select genre, count(*) as books
from books
group by genre;</code></pre>
    </div>

    <p>One row comes back per genre. The rule that follows from this: <strong>every column in the <code>SELECT</code> list must either be grouped by, or be inside an aggregate.</strong> Asking for <code>title</code> alongside <code>count(*)</code> grouped by genre is a question with no answer — there are many titles per genre — and Postgres will refuse.</p>

    <div class="example">
      <p class="example-label">This is an error</p>
      <pre><code>select genre, title, count(*)
from books
group by genre;</code></pre>
    </div>

    <p>You can group by more than one column, which makes piles out of each combination.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select genre, stock &gt; 0 as in_stock, count(*)
from books
group by genre, in_stock;</code></pre>
    </div>

    <h3>Filtering the groups</h3>
    <p><code>WHERE</code> filters rows <em>before</em> grouping. <code>HAVING</code> filters groups <em>after</em>. That ordering is the whole distinction, and it is why you cannot put an aggregate in <code>WHERE</code>.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select author, count(*) as books
from books
group by author
having count(*) &gt; 1;</code></pre>
    </div>

    <div class="note"><strong>The order a query actually runs in:</strong> FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT. This explains a lot, including why a column alias from SELECT cannot be used in WHERE, but can be used in ORDER BY.</div>
  `,
  exercises: [
    {
      id: 'group-1',
      title: 'Count per genre',
      prompt: 'Return each <code>genre</code> and how many books it has, in a column named <code>books</code>.',
      starter: '',
      solution: 'select genre, count(*) as books from books group by genre',
      checkColumnNames: true,
      xp: 15,
    },
    {
      id: 'group-2',
      title: 'Average per genre',
      prompt: 'Return each <code>genre</code> with its average price rounded to 2 decimals, named <code>avg_price</code>, sorted from dearest average to cheapest.',
      starter: '',
      solution: 'select genre, round(avg(price), 2) as avg_price from books group by genre order by avg_price desc',
      checkColumnNames: true,
      xp: 25,
    },
    {
      id: 'group-3',
      title: 'Authors with more than one book',
      prompt: 'Return the <code>author</code> and their book count as <code>books</code>, but only for authors with more than one book in the shop.',
      starter: '',
      solution: 'select author, count(*) as books from books group by author having count(*) > 1',
      checkColumnNames: true,
      xp: 25,
      explain: 'HAVING filters after grouping, which is the only place an aggregate can be tested.',
    },
    {
      id: 'group-4',
      title: 'WHERE and HAVING together',
      prompt: 'Among books published after 1950, return each <code>genre</code> and its total stock as <code>copies</code>, keeping only genres with more than 20 copies.',
      starter: '',
      solution: 'select genre, sum(stock) as copies from books where year > 1950 group by genre having sum(stock) > 20',
      checkColumnNames: true,
      xp: 30,
      explain: 'WHERE trimmed the rows first; HAVING then judged the groups those rows formed.',
    },
  ],
},

{
  id: 'inner-join',
  tier: 'Aggregation and joins',
  title: 'Joining two tables',
  summary: 'Real data lives in several tables. A join puts related rows side by side.',
  seed: SEED_MUSIC,
  body: `
    <p>From here on the dataset is a music streaming service, with four tables: <code>artists</code>, <code>albums</code>, <code>tracks</code> and <code>plays</code>. Open the <strong>Schema</strong> tab beside any exercise to see the columns.</p>
    <p>Notice that <code>albums</code> does not store the artist's name — it stores an <code>artist_id</code> that points at a row in <code>artists</code>. That pointer is a <strong>foreign key</strong>, and storing the name once rather than on every album is the whole idea behind splitting data into tables.</p>
    <p>To see them together, join:</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select artists.name, albums.title
from albums
join artists on artists.id = albums.artist_id;</code></pre>
    </div>

    <p>Read the <code>ON</code> clause as the rule for pairing rows: <em>an album goes with the artist whose id matches the album's artist_id</em>. Every album is paired with its one artist.</p>

    <h3>Aliases make joins readable</h3>
    <p>Table aliases cut the noise, and become necessary once two tables share a column name.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select ar.name, al.title, al.year
from albums al
join artists ar on ar.id = al.artist_id
where al.year &gt;= 2018;</code></pre>
    </div>

    <h3>More than two tables</h3>
    <p>Chain the joins. Each one adds a table and a rule for connecting it to what you already have.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select ar.name, al.title, t.title as track
from tracks t
join albums al on al.id = t.album_id
join artists ar on ar.id = al.artist_id;</code></pre>
    </div>

    <div class="note"><strong>If you forget the ON clause</strong> you get a cross join — every row paired with every row. Twenty tracks and seven artists become 140 meaningless rows. A result far bigger than you expected is usually this.</div>
  `,
  exercises: [
    {
      id: 'join-1',
      title: 'Albums with their artist',
      prompt: 'Return the artist <code>name</code> and album <code>title</code> for every album.',
      starter: '',
      solution: 'select ar.name, al.title from albums al join artists ar on ar.id = al.artist_id',
      xp: 20,
    },
    {
      id: 'join-2',
      title: 'Filtered join',
      prompt: 'Return the artist <code>name</code> and album <code>title</code> for albums released in 2018 or later.',
      starter: '',
      solution: 'select ar.name, al.title from albums al join artists ar on ar.id = al.artist_id where al.year >= 2018',
      xp: 20,
    },
    {
      id: 'join-3',
      title: 'Three tables',
      prompt: 'Return the artist <code>name</code>, the album title as <code>album</code>, and the track title as <code>track</code>, for every track on an album by an artist from India.',
      starter: '',
      solution: `select ar.name, al.title as album, t.title as track
from tracks t
join albums al on al.id = t.album_id
join artists ar on ar.id = al.artist_id
where ar.country = 'India'`,
      checkColumnNames: true,
      xp: 30,
    },
    {
      id: 'join-4',
      title: 'Join then aggregate',
      prompt: 'Return each artist <code>name</code> with how many albums they have, as <code>albums</code>, ordered by the count highest first and then by name A→Z.',
      starter: '',
      solution: `select ar.name, count(*) as albums
from albums al
join artists ar on ar.id = al.artist_id
group by ar.name
order by albums desc, ar.name asc`,
      checkColumnNames: true,
      xp: 30,
      explain: 'Join first to bring the name in, then group by it. This pairing is most of practical SQL.',
    },
  ],
},

{
  id: 'outer-join',
  tier: 'Aggregation and joins',
  title: 'Outer joins and self joins',
  summary: 'An inner join hides rows with no match. Sometimes those are the rows you want.',
  seed: SEED_MUSIC,
  body: `
    <p>The join you have been writing is an <strong>inner</strong> join: it keeps only rows that found a partner. One artist in this dataset — Sigur Ros — has no albums, so an inner join drops them entirely.</p>

    <div class="example">
      <p class="example-label">Sigur Ros is missing from this</p>
      <pre><code>select ar.name, al.title
from artists ar
join albums al on al.artist_id = ar.id;</code></pre>
    </div>

    <p><code>LEFT JOIN</code> keeps every row from the left table whether or not it matched. Where there was no match, the right table's columns come back as <code>NULL</code>.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select ar.name, al.title
from artists ar
left join albums al on al.artist_id = ar.id;</code></pre>
    </div>

    <p><code>RIGHT JOIN</code> is the mirror image, and <code>FULL OUTER JOIN</code> keeps unmatched rows from both sides. In practice most people write everything as <code>LEFT JOIN</code> and order the tables to suit.</p>

    <h3>Finding what is missing</h3>
    <p>A left join plus <code>IS NULL</code> is the standard way to ask "which rows have no match?"</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select ar.name
from artists ar
left join albums al on al.artist_id = ar.id
where al.id is null;</code></pre>
    </div>

    <div class="note"><strong>A common mistake:</strong> putting a condition on the right table in <code>WHERE</code> rather than in <code>ON</code>. <code>where al.year = 2018</code> throws away the <code>NULL</code> rows and quietly turns your left join back into an inner join. Conditions on the outer table belong in <code>ON</code>.</div>

    <h3>Counting with outer joins</h3>
    <p>Use <code>count(al.id)</code>, not <code>count(*)</code>. The unmatched row still exists, so <code>count(*)</code> would report 1 album for an artist with none.</p>

    <h3>Self joins</h3>
    <p>A table can join to itself, which is how you compare rows within one table. Alias it twice so the two copies have different names.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select a.title, b.title
from albums a
join albums b on a.artist_id = b.artist_id and a.id &lt; b.id;</code></pre>
    </div>
  `,
  exercises: [
    {
      id: 'outer-1',
      title: 'Keep everyone',
      prompt: 'Return every artist <code>name</code> and their album <code>title</code>, including artists who have no albums.',
      starter: '',
      solution: 'select ar.name, al.title from artists ar left join albums al on al.artist_id = ar.id',
      xp: 20,
    },
    {
      id: 'outer-2',
      title: 'The ones with nothing',
      prompt: 'Return the <code>name</code> of every artist who has no albums at all.',
      starter: '',
      solution: 'select ar.name from artists ar left join albums al on al.artist_id = ar.id where al.id is null',
      xp: 25,
      explain: 'Left join then test the right side for NULL — the standard "find the missing" pattern.',
    },
    {
      id: 'outer-3',
      title: 'Counting honestly',
      prompt: 'Return every artist <code>name</code> and their album count as <code>albums</code>, including zeroes. Sort by count descending, then name A→Z.',
      starter: '',
      solution: `select ar.name, count(al.id) as albums
from artists ar
left join albums al on al.artist_id = ar.id
group by ar.name
order by albums desc, ar.name asc`,
      checkColumnNames: true,
      xp: 30,
      explain: 'count(al.id) ignores the NULL from the unmatched row, so the artist with no albums scores 0 rather than 1.',
    },
    {
      id: 'outer-4',
      title: 'Pairs from one table',
      prompt: 'Using a self join on <code>albums</code>, return pairs of albums by the same artist as <code>first_album</code> and <code>second_album</code>. List each pair once, not twice.',
      starter: '',
      solution: `select a.title as first_album, b.title as second_album
from albums a
join albums b on a.artist_id = b.artist_id and a.id < b.id`,
      checkColumnNames: true,
      xp: 30,
      explain: 'The a.id < b.id condition is what stops each pair appearing twice and stops an album pairing with itself.',
    },
  ],
},

{
  id: 'set-ops',
  tier: 'Aggregation and joins',
  title: 'UNION, INTERSECT and EXCEPT',
  summary: 'Stack result sets on top of each other instead of side by side.',
  seed: SEED_MUSIC,
  body: `
    <p>Joins widen a result — more columns. Set operations lengthen it — more rows. They combine two complete queries, and the two must return the same number of columns with compatible types.</p>

    <h3>UNION</h3>
    <p><code>UNION</code> stacks two results and removes duplicates. <code>UNION ALL</code> stacks them and keeps everything.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title from tracks where seconds &gt; 300
union
select title from tracks where is_single;</code></pre>
    </div>

    <div class="note"><strong>Prefer <code>UNION ALL</code> unless you actually need deduplication.</strong> Plain <code>UNION</code> has to sort or hash every row to find duplicates, which costs real time on large results.</div>

    <h3>INTERSECT</h3>
    <p>Rows appearing in both results.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title from tracks where seconds &gt; 250
intersect
select title from tracks where is_single;</code></pre>
    </div>

    <h3>EXCEPT</h3>
    <p>Rows in the first result that are not in the second. Order matters here — unlike <code>UNION</code>, swapping the two queries changes the answer.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title from tracks
except
select title from tracks where is_single;</code></pre>
    </div>

    <p>An <code>ORDER BY</code> at the end applies to the combined result, not to either half.</p>
  `,
  exercises: [
    {
      id: 'set-1',
      title: 'Stack two lists',
      prompt: 'Return one column of names: every artist <code>name</code> plus every album <code>title</code>, with duplicates removed. Name the column <code>label</code>.',
      starter: '',
      solution: 'select name as label from artists union select title as label from albums',
      checkColumnNames: true,
      xp: 20,
    },
    {
      id: 'set-2',
      title: 'In both',
      prompt: 'Return the <code>title</code> of tracks that are both singles and longer than 250 seconds, using a set operation rather than AND.',
      starter: '',
      solution: 'select title from tracks where is_single intersect select title from tracks where seconds > 250',
      xp: 25,
    },
    {
      id: 'set-3',
      title: 'In the first only',
      prompt: 'Return the <code>title</code> of tracks that are not singles, using <code>EXCEPT</code>.',
      starter: '',
      solution: 'select title from tracks except select title from tracks where is_single',
      xp: 25,
    },
    {
      id: 'set-4',
      title: 'Keeping duplicates',
      prompt: 'Count how many rows come back from stacking every track title with every album title, keeping duplicates. Name the column <code>total</code>.',
      starter: '',
      solution: 'select count(*) as total from (select title from tracks union all select title from albums) x',
      checkColumnNames: true,
      xp: 30,
      explain: 'UNION ALL keeps every row, so the count is simply the two table sizes added together.',
    },
  ],
},

/* ============================== TIER III ============================== */

{
  id: 'subqueries',
  tier: 'Composition',
  title: 'Subqueries and EXISTS',
  summary: 'A query can contain another query. That is how you filter by something you have to compute first.',
  seed: SEED_MUSIC,
  body: `
    <p>Some questions need two steps. "Which tracks are longer than average?" requires knowing the average before you can compare against it. A <strong>subquery</strong> does the first step inside the second.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title, seconds
from tracks
where seconds &gt; (select avg(seconds) from tracks);</code></pre>
    </div>

    <p>The inner query returns a single value, so it can sit on the right of <code>&gt;</code> like any number.</p>

    <h3>Subqueries returning a list</h3>
    <p>With <code>IN</code>, the subquery can return many rows.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select title from albums
where artist_id in (select id from artists where country = 'India');</code></pre>
    </div>

    <h3>Correlated subqueries</h3>
    <p>A <strong>correlated</strong> subquery refers to the outer query's row, so it is re-evaluated for each one. Here the inner query changes meaning for every album:</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select al.title,
       (select count(*) from tracks t where t.album_id = al.id) as tracks
from albums al;</code></pre>
    </div>

    <h3>EXISTS</h3>
    <p><code>EXISTS</code> asks only whether the subquery returns any row at all. It stops at the first match, so it is usually faster than counting.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select ar.name from artists ar
where exists (select 1 from albums al where al.artist_id = ar.id);</code></pre>
    </div>

    <p><code>NOT EXISTS</code> is the reliable way to ask "which rows have no match".</p>

    <div class="note"><strong>Avoid <code>NOT IN</code> with a column that can be NULL.</strong> If the subquery returns even one <code>NULL</code>, <code>NOT IN</code> returns no rows at all — every comparison becomes unknown. <code>NOT EXISTS</code> does not have this trap.</div>
  `,
  exercises: [
    {
      id: 'sub-1',
      title: 'Compare against an aggregate',
      prompt: 'Return <code>title</code> and <code>seconds</code> for tracks longer than the average track length.',
      starter: '',
      solution: 'select title, seconds from tracks where seconds > (select avg(seconds) from tracks)',
      xp: 20,
    },
    {
      id: 'sub-2',
      title: 'Filter by a list',
      prompt: 'Return the <code>title</code> of every album by an artist from India.',
      starter: '',
      solution: "select title from albums where artist_id in (select id from artists where country = 'India')",
      xp: 20,
    },
    {
      id: 'sub-3',
      title: 'A correlated count',
      prompt: 'Return each album <code>title</code> and how many tracks it has, as <code>tracks</code>, using a correlated subquery.',
      starter: '',
      solution: 'select al.title, (select count(*) from tracks t where t.album_id = al.id) as tracks from albums al',
      checkColumnNames: true,
      xp: 25,
    },
    {
      id: 'sub-4',
      title: 'Only if something exists',
      prompt: 'Return the <code>name</code> of artists who have at least one album, using <code>EXISTS</code>.',
      starter: '',
      solution: 'select ar.name from artists ar where exists (select 1 from albums al where al.artist_id = ar.id)',
      xp: 25,
    },
    {
      id: 'sub-5',
      title: 'The safe way to find gaps',
      prompt: 'Return the <code>title</code> of every track that has never been played, using <code>NOT EXISTS</code> against the <code>plays</code> table.',
      starter: '',
      solution: 'select t.title from tracks t where not exists (select 1 from plays p where p.track_id = t.id)',
      xp: 30,
      explain: 'NOT EXISTS handles NULLs correctly, which is why it is preferred over NOT IN for this.',
    },
  ],
},

{
  id: 'ctes',
  tier: 'Composition',
  title: 'CTEs and recursion',
  summary: 'WITH gives a subquery a name, which turns a nested mess into readable steps.',
  seed: SEED_ORG,
  body: `
    <p>A <strong>common table expression</strong> is a named subquery written before the main query. It does the same job as a subquery in <code>FROM</code>, but reads top-to-bottom instead of inside-out.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>with long_tracks as (
  select * from tracks where seconds &gt; 250
)
select album_id, count(*) from long_tracks group by album_id;</code></pre>
    </div>

    <p>You can define several, and each may refer to the ones before it. That is what makes CTEs good for pipelines — every step gets a name and can be read on its own.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>with per_album as (
  select album_id, count(*) as n from tracks group by album_id
), busy as (
  select * from per_album where n &gt;= 2
)
select * from busy;</code></pre>
    </div>

    <h3>Recursive CTEs</h3>
    <p>This stage adds a <code>staff</code> table where each person has a <code>manager_id</code> pointing at another row in the same table. Questions like "everyone under Radha, at any depth" cannot be answered by a fixed number of joins, because the depth is not known in advance.</p>
    <p><code>WITH RECURSIVE</code> handles it. It has two halves joined by <code>UNION ALL</code>: an <strong>anchor</strong> that produces the starting rows, and a <strong>recursive term</strong> that refers back to the CTE itself and keeps producing rows until it produces none.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>with recursive chain as (
  select id, name, manager_id, 1 as depth
  from staff where manager_id is null      -- anchor: the top
  union all
  select s.id, s.name, s.manager_id, c.depth + 1
  from staff s
  join chain c on s.manager_id = c.id      -- recursive term
)
select name, depth from chain order by depth, name;</code></pre>
    </div>

    <p>Read the recursive term as: <em>anyone whose manager is already in the chain also belongs in the chain</em>. Postgres repeats it until a round adds nothing.</p>

    <div class="note"><strong>Always make sure it terminates.</strong> If the data contains a cycle — A manages B who manages A — this runs forever. A depth counter with <code>where depth &lt; 10</code> is a cheap safeguard.</div>
  `,
  exercises: [
    {
      id: 'cte-1',
      title: 'Name a step',
      prompt: 'Using a CTE named <code>long_tracks</code> holding tracks over 250 seconds, return <code>album_id</code> and the count as <code>n</code>, for albums with at least two such tracks.',
      starter: '',
      solution: `with long_tracks as (
  select * from tracks where seconds > 250
)
select album_id, count(*) as n from long_tracks group by album_id having count(*) >= 2`,
      checkColumnNames: true,
      xp: 25,
    },
    {
      id: 'cte-2',
      title: 'Two steps in a row',
      prompt: 'Using two CTEs, first count tracks per album as <code>n</code>, then return only the albums where <code>n</code> is 2 or more. Return <code>album_id</code> and <code>n</code>.',
      starter: '',
      solution: `with per_album as (
  select album_id, count(*) as n from tracks group by album_id
), busy as (
  select * from per_album where n >= 2
)
select album_id, n from busy`,
      checkColumnNames: true,
      xp: 25,
    },
    {
      id: 'cte-3',
      title: 'Walking down the tree',
      prompt: 'Using <code>WITH RECURSIVE</code> on <code>staff</code>, return every person\'s <code>name</code> and their <code>depth</code> in the org, where the person with no manager is depth 1. Sort by depth then name.',
      starter: '',
      solution: `with recursive chain as (
  select id, name, manager_id, 1 as depth
  from staff where manager_id is null
  union all
  select s.id, s.name, s.manager_id, c.depth + 1
  from staff s join chain c on s.manager_id = c.id
)
select name, depth from chain order by depth, name`,
      checkColumnNames: true,
      xp: 35,
      explain: 'The anchor seeds the result; the recursive term keeps pulling in anyone whose manager is already there.',
    },
    {
      id: 'cte-4',
      title: 'One person\'s whole subtree',
      prompt: 'Return the <code>name</code> of everyone who reports to Sam Okafor at any depth, not including Sam. Sort by name.',
      starter: '',
      solution: `with recursive subtree as (
  select id, name from staff where name = 'Sam Okafor'
  union all
  select s.id, s.name from staff s join subtree t on s.manager_id = t.id
)
select name from subtree where name <> 'Sam Okafor' order by name`,
      xp: 35,
    },
  ],
},

{
  id: 'views',
  tier: 'Composition',
  title: 'Views and materialized views',
  summary: 'Save a query under a name so the rest of the system can use it like a table.',
  seed: SEED_MUSIC,
  body: `
    <p>A <strong>view</strong> is a stored query that behaves like a table. It holds no data of its own — every time you select from it, the underlying query runs.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>create view singles as
select t.id, t.title, al.title as album
from tracks t join albums al on al.id = t.album_id
where t.is_single;</code></pre>
    </div>

    <p>Then <code>select * from singles</code> works anywhere a table would. Views are how you give a complicated join a simple name, and how you expose a safe subset of a table to people who should not see all of it.</p>

    <p><code>CREATE OR REPLACE VIEW</code> updates the definition. <code>DROP VIEW</code> removes it. Replacing a view cannot change the existing columns' names or types — only add new ones at the end.</p>

    <h3>Materialized views</h3>
    <p>A <strong>materialized</strong> view does store its results. Reading it is fast because nothing is recomputed, but the data is a snapshot and goes stale until you refresh it.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>create materialized view play_counts as
select track_id, count(*) as plays from plays group by track_id;

refresh materialized view play_counts;</code></pre>
    </div>

    <div class="note"><strong>The trade-off in one line:</strong> a plain view is always correct and costs time on every read; a materialized view is fast to read and correct only as of its last refresh. Choose based on how stale you can afford to be.</div>
  `,
  exercises: [
    {
      id: 'view-1',
      title: 'Create a view',
      prompt: 'Create a view named <code>singles</code> returning <code>id</code>, <code>title</code> and <code>seconds</code> for every track where <code>is_single</code> is true.',
      starter: '',
      solution: 'create view singles as select id, title, seconds from tracks where is_single',
      check: 'select id, title, seconds from singles order by id',
      xp: 25,
    },
    {
      id: 'view-2',
      title: 'A view over a join',
      prompt: 'Create a view named <code>track_artist</code> with columns <code>track</code>, <code>album</code> and <code>artist</code>, joining tracks to their album and artist.',
      starter: '',
      solution: `create view track_artist as
select t.title as track, al.title as album, ar.name as artist
from tracks t
join albums al on al.id = t.album_id
join artists ar on ar.id = al.artist_id`,
      check: 'select track, album, artist from track_artist order by track',
      xp: 30,
    },
    {
      id: 'view-3',
      title: 'A materialized view',
      prompt: 'Create a materialized view named <code>play_counts</code> with columns <code>track_id</code> and <code>plays</code>, counting rows in <code>plays</code> per track.',
      starter: '',
      solution: 'create materialized view play_counts as select track_id, count(*) as plays from plays group by track_id',
      check: 'select track_id, plays from play_counts order by track_id',
      xp: 30,
      explain: 'This one stores its rows. New plays will not appear until you REFRESH MATERIALIZED VIEW.',
    },
  ],
},

{
  id: 'types-dates',
  tier: 'Composition',
  title: 'Types, casting and dates',
  summary: 'Every value has a type. Dates and times have the most rules, and the most traps.',
  seed: SEED_MUSIC,
  body: `
    <p>Postgres is strict about types. Each column has one, and it decides what operations are allowed. The ones you will meet constantly:</p>
    <ul>
      <li><code>int</code>, <code>bigint</code> — whole numbers</li>
      <li><code>numeric(p,s)</code> — exact decimals; use this for money</li>
      <li><code>real</code>, <code>double precision</code> — approximate floats; never use for money</li>
      <li><code>text</code> — strings of any length</li>
      <li><code>boolean</code> — true, false or null</li>
      <li><code>date</code>, <code>timestamp</code>, <code>timestamptz</code>, <code>interval</code></li>
    </ul>

    <div class="note"><strong>Why numeric for money:</strong> <code>0.1 + 0.2</code> in floating point is not exactly <code>0.3</code>. Over a million rows that error is real. <code>numeric</code> stores decimals exactly.</div>

    <h3>Casting</h3>
    <p><code>CAST(value AS type)</code> converts, and <code>value::type</code> is the shorter Postgres form.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select '42'::int + 1, 3.7::int, seconds::text from tracks limit 1;</code></pre>
    </div>

    <p>Casting a numeric to <code>int</code> rounds; casting to <code>text</code> always works; casting nonsense like <code>'abc'::int</code> raises an error rather than returning null.</p>

    <h3>Dates and intervals</h3>
    <p>Subtracting two timestamps gives an <code>interval</code>. Adding an interval to a timestamp gives a timestamp.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select played_at,
       played_at + interval '1 day' as tomorrow,
       played_at::date as just_the_day
from plays limit 3;</code></pre>
    </div>

    <h3>Pulling parts out</h3>
    <p><code>extract(field from value)</code> gets a component. <code>date_trunc('month', value)</code> rounds down to the start of a period, which is the standard way to group by month.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select date_trunc('day', played_at) as day, count(*)
from plays
group by day
order by day;</code></pre>
    </div>

    <p><code>to_char(value, 'YYYY-MM')</code> formats a date as text when you need a specific display shape.</p>
  `,
  exercises: [
    {
      id: 'type-1',
      title: 'Cast a value',
      prompt: 'Return each track <code>title</code> and its length in whole minutes as <code>minutes</code>, by dividing seconds by 60 and casting to <code>int</code>.',
      starter: '',
      solution: 'select title, (seconds / 60)::int as minutes from tracks',
      checkColumnNames: true,
      xp: 20,
    },
    {
      id: 'type-2',
      title: 'Just the date',
      prompt: 'Return <code>listener</code> and the date part of <code>played_at</code> as <code>day</code>, for every row in <code>plays</code>.',
      starter: '',
      solution: 'select listener, played_at::date as day from plays',
      checkColumnNames: true,
      xp: 20,
    },
    {
      id: 'type-3',
      title: 'Group by period',
      prompt: 'Return the number of plays per day: a column <code>day</code> from <code>date_trunc</code> on <code>played_at</code>, and <code>plays</code> counting the rows. Sort by day.',
      starter: '',
      solution: "select date_trunc('day', played_at) as day, count(*) as plays from plays group by day order by day",
      checkColumnNames: true,
      xp: 30,
    },
    {
      id: 'type-4',
      title: 'Arithmetic on time',
      prompt: 'Return <code>listener</code>, <code>played_at</code>, and a column <code>expires</code> that is 30 days after <code>played_at</code>.',
      starter: '',
      solution: "select listener, played_at, played_at + interval '30 days' as expires from plays",
      checkColumnNames: true,
      xp: 25,
    },
    {
      id: 'type-5',
      title: 'Extract a component',
      prompt: 'Return the day of the month as <code>dom</code> and the count of plays as <code>plays</code>, grouped by day of month, sorted by <code>dom</code>.',
      starter: '',
      solution: "select extract(day from played_at) as dom, count(*) as plays from plays group by dom order by dom",
      checkColumnNames: true,
      xp: 25,
    },
  ],
},

/* ============================== TIER IV ============================== */

{
  id: 'dml',
  tier: 'Writing data',
  title: 'INSERT, UPDATE and DELETE',
  summary: 'Changing data is easier than reading it, and far less forgiving.',
  seed: SEED_SHOP,
  body: `
    <p>This tier uses a small shop: <code>customers</code> and <code>orders</code>. You can damage it freely — <strong>Reset data</strong> restores it, and every Run starts from a clean copy anyway.</p>

    <h3>INSERT</h3>
    <p>Name the columns you are supplying. Anything you leave out gets its default, or <code>NULL</code>.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>insert into customers (name, email, city)
values ('Kiran Rao', 'kiran@example.com', 'Chennai');</code></pre>
    </div>

    <p>Several rows at once is one statement and much faster than many:</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>insert into customers (name, email) values
  ('A', 'a@example.com'),
  ('B', 'b@example.com');</code></pre>
    </div>

    <h3>UPDATE</h3>
    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>update orders set status = 'shipped' where id = 5;</code></pre>
    </div>

    <div class="note"><strong>The most expensive mistake in SQL</strong> is an <code>UPDATE</code> or <code>DELETE</code> with no <code>WHERE</code>. It changes every row, silently and successfully. Write the <code>WHERE</code> first, run it as a <code>SELECT</code> to see what it matches, and only then turn it into an update.</div>

    <h3>DELETE</h3>
    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>delete from orders where status = 'cancelled';</code></pre>
    </div>

    <h3>RETURNING</h3>
    <p>Postgres can hand back the rows it just changed, which saves a second query — and is the only way to learn a generated <code>id</code>.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>insert into customers (name, email)
values ('Zoya Ali', 'zoya@example.com')
returning id, name;</code></pre>
    </div>
  `,
  exercises: [
    {
      id: 'dml-1',
      title: 'Insert one row',
      prompt: 'Add a customer named <code>Kiran Rao</code> with email <code>kiran@example.com</code> and city <code>Chennai</code>.',
      starter: '',
      solution: "insert into customers (name, email, city) values ('Kiran Rao', 'kiran@example.com', 'Chennai')",
      check: 'select name, email, city from customers order by id',
      xp: 20,
    },
    {
      id: 'dml-2',
      title: 'Insert several',
      prompt: 'Add two customers in one statement: <code>Nita Bose</code> (<code>nita@example.com</code>) and <code>Omar Farouk</code> (<code>omar@example.com</code>). Leave city unset for both.',
      starter: '',
      solution: "insert into customers (name, email) values ('Nita Bose', 'nita@example.com'), ('Omar Farouk', 'omar@example.com')",
      check: 'select name, email, city from customers order by id',
      xp: 25,
    },
    {
      id: 'dml-3',
      title: 'Update with a filter',
      prompt: 'Mark every <code>pending</code> order as <code>shipped</code>.',
      starter: '',
      solution: "update orders set status = 'shipped' where status = 'pending'",
      check: 'select id, status from orders order by id',
      xp: 25,
    },
    {
      id: 'dml-4',
      title: 'Update using a calculation',
      prompt: 'Apply a 10% discount to every order placed before <code>2026-03-01</code>: set <code>total</code> to 90% of its current value, rounded to 2 decimals.',
      starter: '',
      solution: "update orders set total = round(total * 0.9, 2) where placed_on < '2026-03-01'",
      check: 'select id, total from orders order by id',
      xp: 30,
    },
    {
      id: 'dml-5',
      title: 'Delete carefully',
      prompt: 'Delete every order with status <code>cancelled</code>.',
      starter: '',
      solution: "delete from orders where status = 'cancelled'",
      check: 'select id, status from orders order by id',
      xp: 20,
    },
    {
      id: 'dml-6',
      title: 'Update from another table',
      prompt: 'Set the <code>city</code> to <code>Pune</code> for every customer who has placed at least one order with a total above 1000.',
      starter: '',
      solution: `update customers c set city = 'Pune'
where exists (select 1 from orders o where o.customer_id = c.id and o.total > 1000)`,
      check: 'select name, city from customers order by id',
      xp: 35,
    },
  ],
},

{
  id: 'ddl',
  tier: 'Writing data',
  title: 'Creating tables and constraints',
  summary: 'Constraints are rules the database enforces for you. They are cheaper than bugs.',
  seed: SEED_SHOP,
  body: `
    <p><code>CREATE TABLE</code> defines a table's columns, their types, and the rules their values must obey.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>create table products (
  id       serial primary key,
  sku      text not null unique,
  name     text not null,
  price    numeric(8,2) not null check (price &gt;= 0),
  category text default 'general'
);</code></pre>
    </div>

    <h3>The constraints worth knowing</h3>
    <ul>
      <li><code>NOT NULL</code> — the column must have a value.</li>
      <li><code>UNIQUE</code> — no two rows may share this value. <code>NULL</code>s are exempt and may repeat.</li>
      <li><code>PRIMARY KEY</code> — the row's identity. Equivalent to <code>NOT NULL</code> plus <code>UNIQUE</code>, and there is only one per table.</li>
      <li><code>REFERENCES other(col)</code> — a foreign key. The value must exist in the other table.</li>
      <li><code>CHECK (condition)</code> — any condition you like, tested on every write.</li>
      <li><code>DEFAULT value</code> — used when the column is not supplied.</li>
    </ul>

    <p><code>serial</code> is shorthand for an auto-incrementing integer. Newer code often prefers <code>generated always as identity</code>, which is the standard spelling of the same idea.</p>

    <h3>Foreign key behaviour</h3>
    <p>A foreign key stops you deleting a row that others depend on. You can say what should happen instead:</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>create table order_lines (
  id       serial primary key,
  order_id int not null references orders(id) on delete cascade,
  qty      int not null check (qty &gt; 0)
);</code></pre>
    </div>

    <p><code>ON DELETE CASCADE</code> deletes the children too. <code>ON DELETE SET NULL</code> blanks the reference. The default, <code>RESTRICT</code>, refuses the delete.</p>

    <h3>Changing a table later</h3>
    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>alter table products add column in_stock boolean default true;
alter table products drop column category;
alter table products add constraint price_sane check (price &lt; 1000000);</code></pre>
    </div>

    <div class="note"><strong>Put constraints in the database, not only in your application code.</strong> Applications get rewritten, have bugs, and are bypassed by scripts and consoles. The database is the last line that always holds.</div>
  `,
  exercises: [
    {
      id: 'ddl-1',
      title: 'A table with rules',
      prompt: 'Create a table <code>products</code> with: <code>id</code> serial primary key, <code>sku</code> text not null unique, <code>name</code> text not null, and <code>price</code> numeric(8,2) not null with a check that it is at least 0.',
      starter: '',
      solution: `create table products (
  id serial primary key,
  sku text not null unique,
  name text not null,
  price numeric(8,2) not null check (price >= 0)
)`,
      check: `select column_name, data_type, is_nullable from information_schema.columns
              where table_name = 'products' order by ordinal_position`,
      xp: 30,
    },
    {
      id: 'ddl-2',
      title: 'A default value',
      prompt: 'Create a table <code>notes</code> with <code>id</code> serial primary key, <code>body</code> text not null, and <code>created</code> of type <code>date</code> not null defaulting to <code>current_date</code>.',
      starter: '',
      solution: `create table notes (
  id serial primary key,
  body text not null,
  created date not null default current_date
)`,
      check: `select column_name, column_default is not null as has_default
              from information_schema.columns where table_name = 'notes' order by ordinal_position`,
      xp: 25,
    },
    {
      id: 'ddl-3',
      title: 'A foreign key that cascades',
      prompt: 'Create a table <code>order_lines</code> with <code>id</code> serial primary key, <code>order_id</code> int not null referencing <code>orders(id)</code> with <code>on delete cascade</code>, and <code>qty</code> int not null checking qty is above 0.',
      starter: '',
      solution: `create table order_lines (
  id serial primary key,
  order_id int not null references orders(id) on delete cascade,
  qty int not null check (qty > 0)
)`,
      check: `select tc.constraint_type, rc.delete_rule
              from information_schema.table_constraints tc
              left join information_schema.referential_constraints rc
                on rc.constraint_name = tc.constraint_name
              where tc.table_name = 'order_lines'
              order by tc.constraint_type`,
      xp: 35,
    },
    {
      id: 'ddl-4',
      title: 'Add a column',
      prompt: 'Add a column <code>priority</code> of type <code>int</code> to <code>orders</code>, defaulting to <code>0</code>.',
      starter: '',
      solution: 'alter table orders add column priority int default 0',
      check: `select column_name, data_type from information_schema.columns
              where table_name = 'orders' order by ordinal_position`,
      xp: 25,
    },
  ],
},

{
  id: 'normalisation',
  tier: 'Writing data',
  title: 'Schema design and normal forms',
  summary: 'How you split data into tables decides which bugs are possible at all.',
  seed: SEED_SHOP,
  body: `
    <p>Normalisation is the practice of storing each fact exactly once. The reason is not tidiness — it is that duplicated facts eventually disagree.</p>
    <p>Picture a single flat table holding an order, the customer's name, and the customer's city on every row. Three problems follow immediately:</p>
    <ul>
      <li><strong>Update anomaly.</strong> A customer moves city, and you must change every one of their order rows. Miss one and the data now contradicts itself.</li>
      <li><strong>Insert anomaly.</strong> You cannot record a customer who has not ordered yet, because there is no row to put them on.</li>
      <li><strong>Delete anomaly.</strong> Deleting a customer's last order erases the customer.</li>
    </ul>
    <p>Splitting into <code>customers</code> and <code>orders</code>, joined by a foreign key, makes all three impossible.</p>

    <h3>The first three normal forms</h3>
    <p><strong>1NF</strong> — each cell holds a single value, not a list. A <code>tags</code> column containing <code>'rock,jazz,live'</code> violates it; you cannot index it, join on it, or count it reliably.</p>
    <p><strong>2NF</strong> — 1NF, and every non-key column depends on the <em>whole</em> primary key. This only bites with composite keys: in a table keyed by <code>(order_id, product_id)</code>, a <code>product_name</code> column depends on only half the key and belongs elsewhere.</p>
    <p><strong>3NF</strong> — 2NF, and no non-key column depends on another non-key column. If <code>orders</code> holds <code>customer_id</code>, <code>customer_city</code> and <code>customer_pincode</code>, the last two depend on the customer rather than on the order.</p>

    <p>The practical summary most people use: <em>every non-key column describes the key, the whole key, and nothing but the key.</em></p>

    <h3>When to stop</h3>
    <div class="note"><strong>Normalise until it hurts, denormalise until it works.</strong> Normalised schemas need more joins, and there are cases — reporting tables, analytics warehouses, a counter you read constantly — where storing a redundant copy is the right call. Do it knowingly, and have one clear place that owns the truth.</div>

    <p>The exercises below ask you to fix a badly designed table rather than answer a quiz, because that is the actual skill.</p>
  `,
  exercises: [
    {
      id: 'norm-1',
      title: 'Split out the repeated entity',
      prompt: 'A flat table <code>signups</code> exists with columns <code>id</code>, <code>event_name</code>, <code>event_city</code>, <code>person</code>. Create a table <code>events</code> with <code>id</code> serial primary key, <code>name</code> text not null unique, and <code>city</code> text — the table the event facts should have lived in.',
      starter: '',
      solution: 'create table events (id serial primary key, name text not null unique, city text)',
      check: `select column_name, data_type from information_schema.columns
              where table_name = 'events' order by ordinal_position`,
      xp: 30,
    },
    {
      id: 'norm-2',
      title: 'Move a derived column out',
      prompt: 'The <code>orders</code> table should not store customer city. Remove the redundancy by creating a view <code>orders_with_city</code> with columns <code>order_id</code>, <code>total</code> and <code>city</code>, joining orders to customers instead.',
      starter: '',
      solution: `create view orders_with_city as
select o.id as order_id, o.total, c.city
from orders o join customers c on c.id = o.customer_id`,
      check: 'select order_id, total, city from orders_with_city order by order_id',
      xp: 30,
      explain: 'A view gives you the convenience of the flat shape without storing the fact twice.',
    },
    {
      id: 'norm-3',
      title: 'A proper join table',
      prompt: 'Model a many-to-many link between orders and products. Create <code>order_products</code> with <code>order_id</code> int not null referencing <code>orders(id)</code>, <code>product_id</code> int not null, <code>qty</code> int not null, and a primary key across <code>(order_id, product_id)</code>.',
      starter: '',
      solution: `create table order_products (
  order_id int not null references orders(id),
  product_id int not null,
  qty int not null,
  primary key (order_id, product_id)
)`,
      check: `select column_name from information_schema.key_column_usage
              where table_name = 'order_products' order by ordinal_position`,
      xp: 35,
      explain: 'A composite primary key is what stops the same product being added to one order twice.',
    },
  ],
},

{
  id: 'transactions',
  tier: 'Writing data',
  title: 'Transactions and isolation',
  summary: 'A transaction makes several statements behave as one indivisible change.',
  seed: SEED_SHOP,
  body: `
    <p>Moving money between two accounts is two updates. If the second fails after the first succeeded, money has vanished. A <strong>transaction</strong> makes both happen or neither.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>begin;
update accounts set balance = balance - 500 where id = 1;
update accounts set balance = balance + 500 where id = 2;
commit;</code></pre>
    </div>

    <p><code>ROLLBACK</code> instead of <code>COMMIT</code> discards everything since <code>BEGIN</code>.</p>

    <h3>ACID</h3>
    <ul>
      <li><strong>Atomic</strong> — all of it happens, or none of it.</li>
      <li><strong>Consistent</strong> — constraints hold before and after.</li>
      <li><strong>Isolated</strong> — concurrent transactions do not see each other's half-finished work.</li>
      <li><strong>Durable</strong> — once committed, it survives a crash.</li>
    </ul>

    <h3>Savepoints</h3>
    <p>A savepoint is a checkpoint inside a transaction. You can roll back to it without abandoning the whole thing.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>begin;
insert into customers (name, email) values ('X', 'x@example.com');
savepoint after_x;
insert into customers (name, email) values ('Y', 'y@example.com');
rollback to after_x;   -- Y is undone, X survives
commit;</code></pre>
    </div>

    <h3>Isolation levels</h3>
    <p>Isolation is a dial between correctness and concurrency. Postgres offers three:</p>
    <ul>
      <li><strong>Read Committed</strong> (the default) — each statement sees rows committed before <em>that statement</em> began. Two identical queries in one transaction can return different results.</li>
      <li><strong>Repeatable Read</strong> — the whole transaction sees one consistent snapshot taken at its start.</li>
      <li><strong>Serializable</strong> — the strongest: the result is guaranteed to match some order of running the transactions one at a time. Postgres may abort a transaction with a serialization failure, and your application must retry it.</li>
    </ul>

    <div class="note"><strong>The anomalies these prevent:</strong> a <em>dirty read</em> sees uncommitted data (Postgres never allows this). A <em>non-repeatable read</em> is the same row changing within a transaction. A <em>phantom read</em> is new rows appearing that match an earlier filter.</div>

    <p>Set it per transaction with <code>begin transaction isolation level repeatable read;</code></p>
  `,
  exercises: [
    {
      id: 'txn-1',
      title: 'Commit both or neither',
      prompt: 'In a single transaction, mark order 5 as <code>shipped</code> and order 7 as <code>shipped</code>, then commit.',
      starter: '',
      solution: "begin; update orders set status = 'shipped' where id = 5; update orders set status = 'shipped' where id = 7; commit",
      check: 'select id, status from orders order by id',
      xp: 25,
    },
    {
      id: 'txn-2',
      title: 'Undo it all',
      prompt: 'Start a transaction, delete every row from <code>orders</code>, then roll back so nothing is lost.',
      starter: '',
      solution: 'begin; delete from orders; rollback',
      check: 'select count(*)::int as remaining from orders',
      xp: 25,
      explain: 'The delete really ran — rollback is what makes it as if it never did.',
    },
    {
      id: 'txn-3',
      title: 'Partial undo with a savepoint',
      prompt: 'In one transaction: insert a customer <code>Ines Duarte</code> (<code>ines@example.com</code>), set a savepoint, insert <code>Temp Person</code> (<code>temp@example.com</code>), roll back to the savepoint, then commit. Only Ines should survive.',
      starter: '',
      solution: `begin;
insert into customers (name, email) values ('Ines Duarte', 'ines@example.com');
savepoint keep_ines;
insert into customers (name, email) values ('Temp Person', 'temp@example.com');
rollback to keep_ines;
commit`,
      check: 'select name from customers order by id',
      xp: 35,
    },
    {
      id: 'txn-4',
      title: 'Choose an isolation level',
      prompt: 'Run a transaction at <code>repeatable read</code> that sets the status of order 1 to <code>delivered</code>, then commit.',
      starter: '',
      solution: "begin transaction isolation level repeatable read; update orders set status = 'delivered' where id = 1; commit",
      check: 'select id, status from orders order by id',
      xp: 30,
    },
  ],
},

{
  id: 'upsert',
  tier: 'Writing data',
  title: 'Upserts and MERGE',
  summary: 'Insert it if it is new, update it if it is not — without a race condition.',
  seed: SEED_SHOP,
  body: `
    <p>The obvious approach — check whether the row exists, then insert or update — has a gap between the check and the write. Two connections can both find nothing and both insert. The database has to do it atomically instead.</p>

    <h3>ON CONFLICT</h3>
    <p>Postgres's answer attaches to <code>INSERT</code>. It needs a unique constraint to detect the conflict against.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>insert into customers (name, email, city)
values ('Asha Menon', 'asha@example.com', 'Nagpur')
on conflict (email) do update
set city = excluded.city;</code></pre>
    </div>

    <p><code>excluded</code> is the row you tried to insert. So <code>excluded.city</code> is the new value, and plain <code>city</code> is the existing one — which lets you write rules like "keep the larger of the two".</p>

    <h3>Doing nothing on conflict</h3>
    <p>When a duplicate is simply not interesting, skip it silently:</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>insert into customers (name, email)
values ('Asha Menon', 'asha@example.com')
on conflict (email) do nothing;</code></pre>
    </div>

    <h3>MERGE</h3>
    <p><code>MERGE</code> is the SQL standard's version, available since Postgres 15. It reads more like a decision table and can delete as well, which <code>ON CONFLICT</code> cannot.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>merge into customers c
using (values ('dev@example.com', 'Goa')) as v(email, city)
on c.email = v.email
when matched then update set city = v.city
when not matched then insert (name, email, city)
     values ('Unknown', v.email, v.city);</code></pre>
    </div>

    <div class="note"><strong>Which to reach for:</strong> <code>ON CONFLICT</code> for the common "insert or update one row" case — it is shorter and Postgres optimises it well. <code>MERGE</code> when you need several branches, or a delete branch, or portability to other databases.</div>
  `,
  exercises: [
    {
      id: 'upsert-1',
      title: 'Insert or update',
      prompt: 'Upsert a customer with email <code>asha@example.com</code>, name <code>Asha Menon</code> and city <code>Nagpur</code>. On conflict with the existing email, update the city.',
      starter: '',
      solution: `insert into customers (name, email, city)
values ('Asha Menon', 'asha@example.com', 'Nagpur')
on conflict (email) do update set city = excluded.city`,
      check: 'select name, email, city from customers order by id',
      xp: 30,
    },
    {
      id: 'upsert-2',
      title: 'Ignore duplicates',
      prompt: 'Try to insert a customer with email <code>ravi@example.com</code> and name <code>Ravi D</code>, doing nothing if that email already exists.',
      starter: '',
      solution: "insert into customers (name, email) values ('Ravi D', 'ravi@example.com') on conflict (email) do nothing",
      check: 'select count(*)::int as total from customers',
      xp: 25,
    },
    {
      id: 'upsert-3',
      title: 'Insert a genuinely new row',
      prompt: 'Upsert a customer with email <code>tara@example.com</code>, name <code>Tara Sen</code>, city <code>Kolkata</code>, updating the city on conflict. This email is new, so it should insert.',
      starter: '',
      solution: `insert into customers (name, email, city)
values ('Tara Sen', 'tara@example.com', 'Kolkata')
on conflict (email) do update set city = excluded.city`,
      check: 'select name, email, city from customers order by id',
      xp: 25,
    },
    {
      id: 'upsert-4',
      title: 'MERGE with two branches',
      prompt: 'Use <code>MERGE</code> on <code>customers</code> matching <code>email</code> against the value <code>dev@example.com</code> with city <code>Goa</code>: when matched update the city, when not matched insert with name <code>Unknown</code>.',
      starter: '',
      solution: `merge into customers c
using (values ('dev@example.com', 'Goa')) as v(email, city)
on c.email = v.email
when matched then update set city = v.city
when not matched then insert (name, email, city) values ('Unknown', v.email, v.city)`,
      check: 'select name, email, city from customers order by id',
      xp: 35,
    },
  ],
},

/* ============================== TIER V ============================== */

{
  id: 'windows-1',
  tier: 'Analytics',
  title: 'Window functions: the shape of OVER',
  summary: 'Aggregate across related rows without collapsing them into one.',
  seed: SEED_SALES,
  body: `
    <p>This is the concept most people trip on, so start with the difference it makes.</p>
    <p><code>GROUP BY</code> <strong>destroys rows</strong>. Twenty sales become four regional totals, and the individual sales are gone. That is fine when you only want the totals — but useless when you want to see each sale <em>next to</em> its region's total.</p>
    <p>A <strong>window function</strong> computes across a set of related rows while <strong>keeping every row</strong>.</p>

    <div class="example">
      <p class="example-label">Every row survives, and each carries its region's total</p>
      <pre><code>select region, rep, amount,
       sum(amount) over (partition by region) as region_total
from sales;</code></pre>
    </div>

    <p>The <code>OVER</code> clause is what makes it a window function. Everything about the window lives inside it.</p>

    <h3>PARTITION BY</h3>
    <p><code>PARTITION BY</code> splits rows into groups, and the function restarts for each. It is the window equivalent of <code>GROUP BY</code> — except the rows stay.</p>
    <p>Leave it out and the window is the whole result set:</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select rep, amount,
       amount / sum(amount) over () as share_of_all
from sales;</code></pre>
    </div>

    <h3>ORDER BY inside OVER</h3>
    <p>An <code>ORDER BY</code> inside the window ranks or sequences rows within each partition. It has nothing to do with the query's final sort order.</p>

    <h3>The ranking functions</h3>
    <ul>
      <li><code>row_number()</code> — 1, 2, 3, 4. Always distinct, ties broken arbitrarily.</li>
      <li><code>rank()</code> — ties share a rank and leave a gap: 1, 2, 2, 4.</li>
      <li><code>dense_rank()</code> — ties share a rank with no gap: 1, 2, 2, 3.</li>
      <li><code>ntile(n)</code> — splits rows into n roughly equal buckets, for quartiles and deciles.</li>
    </ul>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select region, rep, amount,
       row_number() over (partition by region order by amount desc) as rn
from sales;</code></pre>
    </div>

    <h3>Top N per group</h3>
    <p>This is the classic use, and it needs two steps: number the rows in a subquery or CTE, then filter on that number. You cannot filter on a window function in <code>WHERE</code> — the next stage explains why.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>with ranked as (
  select region, rep, amount,
         row_number() over (partition by region order by amount desc) as rn
  from sales
)
select region, rep, amount from ranked where rn = 1;</code></pre>
    </div>
  `,
  exercises: [
    {
      id: 'win1-1',
      title: 'Keep the rows, add the total',
      prompt: 'Return <code>region</code>, <code>rep</code>, <code>amount</code>, and the total amount for that row\'s region as <code>region_total</code>. All 20 rows should come back.',
      starter: '',
      solution: 'select region, rep, amount, sum(amount) over (partition by region) as region_total from sales',
      checkColumnNames: true,
      xp: 25,
      explain: 'GROUP BY would have given you four rows. The window gives you twenty, each carrying its total.',
    },
    {
      id: 'win1-2',
      title: 'Share of the whole',
      prompt: 'Return <code>rep</code>, <code>amount</code>, and that amount divided by the grand total of all sales, rounded to 4 decimals, as <code>share</code>. Use an empty <code>OVER ()</code>.',
      starter: '',
      solution: 'select rep, amount, round(amount / sum(amount) over (), 4) as share from sales',
      checkColumnNames: true,
      xp: 25,
    },
    {
      id: 'win1-3',
      title: 'Number rows within a group',
      prompt: 'Return <code>region</code>, <code>rep</code>, <code>amount</code> and <code>rn</code>, numbering sales within each region from largest amount to smallest.',
      starter: '',
      solution: 'select region, rep, amount, row_number() over (partition by region order by amount desc) as rn from sales',
      checkColumnNames: true,
      xp: 30,
    },
    {
      id: 'win1-4',
      title: 'rank versus dense_rank',
      prompt: 'Return <code>rep</code>, <code>amount</code>, <code>rank() </code> as <code>r</code> and <code>dense_rank()</code> as <code>dr</code>, both ordered by amount descending across all rows.',
      starter: '',
      solution: 'select rep, amount, rank() over (order by amount desc) as r, dense_rank() over (order by amount desc) as dr from sales',
      checkColumnNames: true,
      xp: 30,
    },
    {
      id: 'win1-5',
      title: 'Top seller per region',
      prompt: 'Return <code>region</code>, <code>rep</code> and <code>amount</code> for the single largest sale in each region. Sort by region.',
      starter: '',
      solution: `with ranked as (
  select region, rep, amount,
         row_number() over (partition by region order by amount desc) as rn
  from sales
)
select region, rep, amount from ranked where rn = 1 order by region`,
      xp: 35,
      explain: 'Number first in a CTE, then filter. This two-step shape is the most reused pattern in analytical SQL.',
    },
    {
      id: 'win1-6',
      title: 'Quartiles',
      prompt: 'Return <code>rep</code>, <code>amount</code> and <code>quartile</code>, splitting all sales into 4 buckets by amount descending.',
      starter: '',
      solution: 'select rep, amount, ntile(4) over (order by amount desc) as quartile from sales',
      checkColumnNames: true,
      xp: 30,
    },
  ],
},

{
  id: 'windows-2',
  tier: 'Analytics',
  title: 'Window frames, LAG and running totals',
  summary: 'The frame decides which rows the window actually sees. Its default surprises everyone.',
  seed: SEED_SALES,
  body: `
    <p>A window has a third part beyond <code>PARTITION BY</code> and <code>ORDER BY</code>: the <strong>frame</strong>, which selects rows relative to the current one.</p>

    <h3>The default that catches people out</h3>
    <p>These two are not the same:</p>

    <div class="example">
      <p class="example-label">Whole partition — the region's total on every row</p>
      <pre><code>sum(amount) over (partition by region)</code></pre>
    </div>

    <div class="example">
      <p class="example-label">Running total — grows row by row</p>
      <pre><code>sum(amount) over (partition by region order by sold_on)</code></pre>
    </div>

    <p>Adding <code>ORDER BY</code> silently changes the default frame from the entire partition to <em>everything up to and including the current row</em>. That is why the second gives a running total. It is not a special function — just a different default frame.</p>

    <h3>Writing the frame yourself</h3>
    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>sum(amount) over (
  partition by region order by sold_on
  rows between unbounded preceding and current row
)</code></pre>
    </div>

    <p>The bounds are <code>UNBOUNDED PRECEDING</code>, <code>n PRECEDING</code>, <code>CURRENT ROW</code>, <code>n FOLLOWING</code>, <code>UNBOUNDED FOLLOWING</code>. A moving average over three rows:</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>avg(amount) over (
  order by sold_on
  rows between 2 preceding and current row
)</code></pre>
    </div>

    <h3>ROWS versus RANGE</h3>
    <p><code>ROWS</code> counts physical rows. <code>RANGE</code> works on values, so all rows with the same <code>ORDER BY</code> value are treated as one unit. With ties they differ: <code>RANGE</code> includes every peer row, <code>ROWS</code> stops at the row. When in doubt, use <code>ROWS</code> — it does what most people mean.</p>

    <h3>Looking at neighbouring rows</h3>
    <ul>
      <li><code>lag(col, n)</code> — the value n rows back (default 1).</li>
      <li><code>lead(col, n)</code> — n rows forward.</li>
      <li><code>first_value(col)</code>, <code>last_value(col)</code>, <code>nth_value(col, n)</code>.</li>
    </ul>

    <div class="example">
      <p class="example-label">Row-to-row change</p>
      <pre><code>select sold_on, amount,
       amount - lag(amount) over (order by sold_on) as change
from sales;</code></pre>
    </div>

    <div class="note"><strong>Watch out for <code>last_value</code>.</strong> With the default frame it means "last row up to the current one" — which is the current row. To get the partition's real last value, write the frame explicitly: <code>rows between unbounded preceding and unbounded following</code>.</div>

    <h3>Naming a window</h3>
    <p>When several functions share a window, define it once:</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select rep, amount,
       sum(amount) over w, avg(amount) over w
from sales
window w as (partition by region order by sold_on);</code></pre>
    </div>

    <h3>Where windows are not allowed</h3>
    <p>Window functions are computed <em>after</em> <code>WHERE</code>, <code>GROUP BY</code> and <code>HAVING</code>, so they cannot appear there — the value does not exist yet. Wrap the query in a CTE or subquery and filter outside it. That constraint is exactly why the top-N pattern needs two steps.</p>
  `,
  exercises: [
    {
      id: 'win2-1',
      title: 'A running total',
      prompt: 'Return <code>region</code>, <code>sold_on</code>, <code>amount</code> and a running total within each region ordered by date, as <code>running</code>.',
      starter: '',
      solution: 'select region, sold_on, amount, sum(amount) over (partition by region order by sold_on) as running from sales',
      checkColumnNames: true,
      xp: 30,
      explain: 'Adding ORDER BY changed the default frame. That is the whole mechanism.',
    },
    {
      id: 'win2-2',
      title: 'An explicit frame',
      prompt: 'Return <code>sold_on</code>, <code>amount</code> and a 3-row moving average as <code>moving_avg</code>, rounded to 2 decimals, ordered by date, using the current row and the two before it.',
      starter: '',
      solution: `select sold_on, amount,
       round(avg(amount) over (order by sold_on rows between 2 preceding and current row), 2) as moving_avg
from sales`,
      checkColumnNames: true,
      xp: 35,
    },
    {
      id: 'win2-3',
      title: 'Compare to the previous row',
      prompt: 'Return <code>sold_on</code>, <code>amount</code>, and the change from the previous sale by date as <code>change</code>. The first row will be null.',
      starter: '',
      solution: 'select sold_on, amount, amount - lag(amount) over (order by sold_on) as change from sales',
      checkColumnNames: true,
      xp: 30,
    },
    {
      id: 'win2-4',
      title: 'Look ahead',
      prompt: 'Return <code>region</code>, <code>sold_on</code>, <code>amount</code> and the next sale amount in the same region by date as <code>next_amount</code>.',
      starter: '',
      solution: 'select region, sold_on, amount, lead(amount) over (partition by region order by sold_on) as next_amount from sales',
      checkColumnNames: true,
      xp: 30,
    },
    {
      id: 'win2-5',
      title: 'First and last, correctly',
      prompt: 'Return <code>region</code>, <code>sold_on</code>, <code>amount</code>, and the region\'s largest amount as <code>region_max</code>, using <code>first_value</code> over a window ordered by amount descending with an explicit frame covering the whole partition.',
      starter: '',
      solution: `select region, sold_on, amount,
       first_value(amount) over (
         partition by region order by amount desc
         rows between unbounded preceding and unbounded following
       ) as region_max
from sales`,
      checkColumnNames: true,
      xp: 35,
      explain: 'The explicit frame is what makes this correct. With the default frame you would get the current row instead.',
    },
    {
      id: 'win2-6',
      title: 'A named window',
      prompt: 'Using a <code>WINDOW</code> clause named <code>w</code> partitioned by region and ordered by <code>sold_on</code>, return <code>region</code>, <code>amount</code>, the running sum as <code>running</code>, and the running count as <code>n</code>.',
      starter: '',
      solution: `select region, amount,
       sum(amount) over w as running,
       count(*) over w as n
from sales
window w as (partition by region order by sold_on)`,
      checkColumnNames: true,
      xp: 30,
    },
    {
      id: 'win2-7',
      title: 'Filtering on a window result',
      prompt: 'Return <code>region</code>, <code>rep</code>, <code>amount</code> for sales whose running total within their region (ordered by date) has passed 8000. Sort by region then <code>sold_on</code>.',
      starter: '',
      solution: `with r as (
  select region, rep, amount, sold_on,
         sum(amount) over (partition by region order by sold_on) as running
  from sales
)
select region, rep, amount from r where running > 8000 order by region, sold_on`,
      xp: 35,
      explain: 'WHERE runs before window functions exist, so the filter has to happen one level out.',
    },
  ],
},

{
  id: 'grouping-sets',
  tier: 'Analytics',
  title: 'ROLLUP, CUBE and pivoting',
  summary: 'Get subtotals and grand totals in one pass, and turn rows into columns.',
  seed: SEED_SALES,
  body: `
    <p>A report usually wants totals at several levels at once: per rep, per region, and overall. Running three queries and stitching them together works, but SQL can do it in one.</p>

    <h3>GROUPING SETS</h3>
    <p>Spell out exactly which groupings you want. The empty set <code>()</code> means the grand total.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select region, rep, sum(amount) as total
from sales
group by grouping sets ((region, rep), (region), ());</code></pre>
    </div>

    <p>Rows from a grouping that excludes a column carry <code>NULL</code> in that column — that is how you spot a subtotal row.</p>

    <h3>ROLLUP</h3>
    <p><code>ROLLUP(a, b)</code> is shorthand for the hierarchy: <code>(a,b)</code>, <code>(a)</code>, <code>()</code>. Use it when the columns nest naturally, like region then rep.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select region, rep, sum(amount) as total
from sales
group by rollup (region, rep);</code></pre>
    </div>

    <h3>CUBE</h3>
    <p><code>CUBE(a, b)</code> gives every combination: <code>(a,b)</code>, <code>(a)</code>, <code>(b)</code>, <code>()</code>. Use it when the columns are independent dimensions.</p>

    <h3>Telling a subtotal from a real NULL</h3>
    <p><code>grouping(col)</code> returns 1 when the column was rolled up and 0 when it holds a genuine value. Without it you cannot distinguish a subtotal row from a row whose value is actually <code>NULL</code>.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select coalesce(region, 'ALL') as region,
       grouping(region) as is_subtotal,
       sum(amount) as total
from sales
group by rollup (region);</code></pre>
    </div>

    <h3>Pivoting</h3>
    <p>Postgres has no <code>PIVOT</code> keyword. The idiom is conditional aggregation: one aggregate per output column, each filtered to the value it represents.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select rep,
       sum(amount) filter (where region = 'West')  as west,
       sum(amount) filter (where region = 'North') as north
from sales
group by rep;</code></pre>
    </div>

    <p><code>FILTER</code> is the clean Postgres spelling. <code>sum(case when ... then amount end)</code> does the same and works everywhere.</p>
  `,
  exercises: [
    {
      id: 'gs-1',
      title: 'Subtotals with ROLLUP',
      prompt: 'Return <code>region</code>, <code>rep</code> and <code>total</code> using <code>rollup (region, rep)</code>.',
      starter: '',
      solution: 'select region, rep, sum(amount) as total from sales group by rollup (region, rep)',
      checkColumnNames: true,
      xp: 30,
    },
    {
      id: 'gs-2',
      title: 'Every combination',
      prompt: 'Return <code>region</code>, <code>rep</code> and <code>total</code> using <code>cube (region, rep)</code>.',
      starter: '',
      solution: 'select region, rep, sum(amount) as total from sales group by cube (region, rep)',
      checkColumnNames: true,
      xp: 30,
    },
    {
      id: 'gs-3',
      title: 'Label the subtotal rows',
      prompt: 'Using <code>rollup (region)</code>, return <code>region</code> with rolled-up rows shown as <code>ALL</code>, a column <code>is_subtotal</code> from <code>grouping(region)</code>, and <code>total</code>. Sort by <code>is_subtotal</code> then region.',
      starter: '',
      solution: `select coalesce(region, 'ALL') as region,
       grouping(region) as is_subtotal,
       sum(amount) as total
from sales
group by rollup (region)
order by is_subtotal, region`,
      checkColumnNames: true,
      xp: 35,
    },
    {
      id: 'gs-4',
      title: 'Pivot rows into columns',
      prompt: 'Return one row per <code>rep</code> with columns <code>west</code>, <code>north</code>, <code>south</code> and <code>east</code>, each holding that rep\'s total for the region. Use <code>FILTER</code>.',
      starter: '',
      solution: `select rep,
       sum(amount) filter (where region = 'West')  as west,
       sum(amount) filter (where region = 'North') as north,
       sum(amount) filter (where region = 'South') as south,
       sum(amount) filter (where region = 'East')  as east
from sales
group by rep`,
      checkColumnNames: true,
      xp: 35,
    },
  ],
},

{
  id: 'json',
  tier: 'Analytics',
  title: 'JSON and JSONB',
  summary: 'Store and query semi-structured data without giving up SQL.',
  seed: SEED_DOCS,
  body: `
    <p>Postgres has two JSON types. <code>json</code> keeps the raw text exactly as given. <code>jsonb</code> parses it into a binary form: slightly slower to write, much faster to query, and indexable. <strong>Use <code>jsonb</code></strong> unless you need to preserve formatting and key order.</p>
    <p>The <code>profiles</code> table in this stage has a <code>data</code> column of type <code>jsonb</code>.</p>

    <h3>Getting values out</h3>
    <ul>
      <li><code>-&gt;</code> returns JSON. <code>data -&gt; 'city'</code> gives <code>"Pune"</code> with quotes.</li>
      <li><code>-&gt;&gt;</code> returns text. <code>data -&gt;&gt; 'city'</code> gives <code>Pune</code>.</li>
      <li><code>#&gt;</code> and <code>#&gt;&gt;</code> follow a path: <code>data #&gt;&gt; '{usage,queries}'</code>.</li>
    </ul>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select handle,
       data -&gt;&gt; 'city' as city,
       (data #&gt;&gt; '{usage,queries}')::int as queries
from profiles;</code></pre>
    </div>

    <div class="note"><strong>The rule of thumb:</strong> use <code>-&gt;&gt;</code> when the value is going into a comparison, a cast, or output. Use <code>-&gt;</code> only when you need to keep digging into nested JSON.</div>

    <h3>Testing containment</h3>
    <p><code>@&gt;</code> asks whether the left JSON contains the right one. <code>?</code> asks whether a top-level key exists.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select handle from profiles where data @&gt; '{"plan":"pro"}';
select handle from profiles where data ? 'city';</code></pre>
    </div>

    <p>These are the operators a GIN index can accelerate, which is covered in the indexing stage.</p>

    <h3>Expanding JSON into rows</h3>
    <p><code>jsonb_array_elements</code> turns an array into one row per element — the bridge from JSON back to normal SQL.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select p.handle, lang
from profiles p,
     jsonb_array_elements_text(p.data -&gt; 'langs') as lang;</code></pre>
    </div>

    <h3>Building JSON</h3>
    <p><code>jsonb_build_object</code>, <code>jsonb_agg</code> and <code>to_jsonb</code> go the other way, which is how you return a nested document from a query.</p>
  `,
  exercises: [
    {
      id: 'json-1',
      title: 'Pull out a field',
      prompt: 'Return <code>handle</code> and the <code>city</code> field from <code>data</code> as text, in a column named <code>city</code>.',
      starter: '',
      solution: "select handle, data ->> 'city' as city from profiles",
      checkColumnNames: true,
      xp: 25,
    },
    {
      id: 'json-2',
      title: 'Follow a path',
      prompt: 'Return <code>handle</code> and the nested <code>usage.queries</code> value cast to <code>int</code>, as <code>queries</code>, sorted highest first.',
      starter: '',
      solution: "select handle, (data #>> '{usage,queries}')::int as queries from profiles order by queries desc",
      checkColumnNames: true,
      xp: 30,
    },
    {
      id: 'json-3',
      title: 'Filter on a JSON value',
      prompt: 'Return the <code>handle</code> of every profile whose plan is <code>pro</code>, using the containment operator.',
      starter: '',
      solution: `select handle from profiles where data @> '{"plan":"pro"}'`,
      xp: 30,
    },
    {
      id: 'json-4',
      title: 'Expand an array',
      prompt: 'Return <code>handle</code> and <code>lang</code>, one row per language in the <code>langs</code> array. Sort by handle then lang.',
      starter: '',
      solution: `select p.handle, lang
from profiles p, jsonb_array_elements_text(p.data -> 'langs') as lang
order by p.handle, lang`,
      xp: 35,
    },
    {
      id: 'json-5',
      title: 'Build JSON back',
      prompt: 'Return one column <code>doc</code> per profile, a JSON object built with <code>jsonb_build_object</code> holding key <code>handle</code> (the handle) and key <code>city</code> (the city as text).',
      starter: '',
      solution: "select jsonb_build_object('handle', handle, 'city', data ->> 'city') as doc from profiles",
      checkColumnNames: true,
      xp: 30,
    },
  ],
},

{
  id: 'arrays',
  tier: 'Analytics',
  title: 'Arrays and composite types',
  summary: 'A column can hold a list. Sometimes that is right, and often it is not.',
  seed: SEED_DOCS,
  body: `
    <p>Postgres lets any type become an array by adding <code>[]</code>. The <code>profiles</code> table has <code>tags text[]</code>.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select handle, tags, array_length(tags, 1) as n from profiles;</code></pre>
    </div>

    <p>Arrays are 1-indexed, not 0-indexed. <code>tags[1]</code> is the first element.</p>

    <h3>Searching arrays</h3>
    <ul>
      <li><code>'sql' = any(tags)</code> — does the array contain this value?</li>
      <li><code>tags @&gt; array['sql']</code> — containment, and GIN-indexable.</li>
      <li><code>tags &amp;&amp; array['ml','design']</code> — do they overlap at all?</li>
    </ul>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select handle from profiles where 'sql' = any(tags);</code></pre>
    </div>

    <h3>Arrays to rows and back</h3>
    <p><code>unnest</code> expands an array into rows; <code>array_agg</code> collapses rows into an array. Together they let you drop back into ordinary SQL whenever the array shape gets awkward.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select tag, count(*) as n
from profiles, unnest(tags) as tag
group by tag
order by n desc, tag;</code></pre>
    </div>

    <div class="note"><strong>When not to use an array.</strong> If the values need their own attributes, their own constraints, or foreign keys to another table, they are an entity and deserve a table. Arrays suit closed, simple lists — tags, flags, a fixed set of scores. Reach for a join table the moment you want to say anything <em>about</em> an element.</div>

    <h3>Composite types</h3>
    <p>A composite type bundles several fields into one value, and every table already has one named after it.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>create type address as (line text, city text, pin text);</code></pre>
    </div>

    <p>They are useful for function return values. As column types they are usually a mistake — separate columns index better and are easier to query.</p>
  `,
  exercises: [
    {
      id: 'arr-1',
      title: 'Array length',
      prompt: 'Return <code>handle</code> and how many tags each profile has, as <code>n</code>, sorted highest first then by handle.',
      starter: '',
      solution: 'select handle, array_length(tags, 1) as n from profiles order by n desc, handle',
      checkColumnNames: true,
      xp: 25,
    },
    {
      id: 'arr-2',
      title: 'Does it contain a value',
      prompt: 'Return the <code>handle</code> of every profile tagged <code>sql</code>, sorted by handle.',
      starter: '',
      solution: "select handle from profiles where 'sql' = any(tags) order by handle",
      xp: 25,
    },
    {
      id: 'arr-3',
      title: 'Overlap',
      prompt: 'Return the <code>handle</code> of profiles whose tags overlap with <code>{ml, design}</code>, sorted by handle.',
      starter: '',
      solution: "select handle from profiles where tags && array['ml','design'] order by handle",
      xp: 30,
    },
    {
      id: 'arr-4',
      title: 'Count tag usage',
      prompt: 'Return each <code>tag</code> and how many profiles use it as <code>n</code>, most used first, then tag A→Z.',
      starter: '',
      solution: `select tag, count(*) as n
from profiles, unnest(tags) as tag
group by tag
order by n desc, tag`,
      checkColumnNames: true,
      xp: 35,
    },
    {
      id: 'arr-5',
      title: 'Rows back into an array',
      prompt: 'Return one row per city as <code>city</code> (from <code>data -&gt;&gt; \'city\'</code>) with an array of the handles there, as <code>handles</code>, ordered by city. Aggregate the handles in alphabetical order.',
      starter: '',
      solution: `select data ->> 'city' as city, array_agg(handle order by handle) as handles
from profiles
group by city
order by city`,
      checkColumnNames: true,
      xp: 35,
    },
  ],
},

{
  id: 'fts',
  tier: 'Analytics',
  title: 'Full-text search',
  summary: 'Searching prose properly needs more than LIKE.',
  seed: SEED_DOCS,
  body: `
    <p><code>LIKE '%query%'</code> is a substring match. It cannot tell that "querying" and "queries" share a root, it ranks nothing, and it cannot use an ordinary index when the pattern starts with <code>%</code>. Full-text search solves all three.</p>

    <h3>The two types</h3>
    <ul>
      <li><code>tsvector</code> — a document processed into normalised words with positions.</li>
      <li><code>tsquery</code> — a search expression, with <code>&amp;</code> (and), <code>|</code> (or), <code>!</code> (not).</li>
    </ul>
    <p><code>@@</code> tests whether a vector matches a query.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select handle
from profiles
where to_tsvector('english', bio) @@ to_tsquery('english', 'query');</code></pre>
    </div>

    <p>This matches "queries" and "querying" too, because the English configuration reduces words to their stems and drops common words like "the" and "for".</p>

    <h3>Writing the query</h3>
    <ul>
      <li><code>to_tsquery</code> — strict syntax, you supply the operators.</li>
      <li><code>plainto_tsquery</code> — takes plain user input and ANDs the words.</li>
      <li><code>phraseto_tsquery</code> — requires the words adjacent, in order.</li>
      <li><code>websearch_to_tsquery</code> — accepts quotes and <code>OR</code> the way a search box user expects. Usually the right one for user input.</li>
    </ul>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select handle
from profiles
where to_tsvector('english', bio) @@ websearch_to_tsquery('english', 'postgres OR pricing');</code></pre>
    </div>

    <h3>Ranking</h3>
    <p><code>ts_rank</code> scores how well a document matches, so you can order by relevance rather than by chance.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select handle,
       ts_rank(to_tsvector('english', bio), plainto_tsquery('english', 'engineer')) as rank
from profiles
order by rank desc;</code></pre>
    </div>

    <div class="note"><strong>In production, do not compute the tsvector on every query.</strong> Store it as a generated column and put a GIN index on it, or the search rebuilds every document on every search. The indexing stage covers the index; generated columns appear in the partitioning stage.</div>
  `,
  exercises: [
    {
      id: 'fts-1',
      title: 'A stemmed match',
      prompt: 'Return the <code>handle</code> of profiles whose <code>bio</code> matches the English term <code>query</code>, sorted by handle.',
      starter: '',
      solution: "select handle from profiles where to_tsvector('english', bio) @@ to_tsquery('english', 'query') order by handle",
      xp: 30,
      explain: 'It matched "queries" and "query" alike, because both stem to the same root.',
    },
    {
      id: 'fts-2',
      title: 'Two terms',
      prompt: 'Return the <code>handle</code> of profiles whose bio matches both <code>postgres</code> and <code>engineer</code>, using <code>to_tsquery</code> with the AND operator.',
      starter: '',
      solution: "select handle from profiles where to_tsvector('english', bio) @@ to_tsquery('english', 'postgres & engineer')",
      xp: 30,
    },
    {
      id: 'fts-3',
      title: 'Search-box input',
      prompt: 'Return the <code>handle</code> of profiles whose bio matches <code>dashboards</code> or <code>forecasting</code>, using <code>websearch_to_tsquery</code>. Sort by handle.',
      starter: '',
      solution: "select handle from profiles where to_tsvector('english', bio) @@ websearch_to_tsquery('english', 'dashboards OR forecasting') order by handle",
      xp: 30,
    },
    {
      id: 'fts-4',
      title: 'Rank by relevance',
      prompt: 'Return <code>handle</code> and <code>rank</code> from <code>ts_rank</code> over the bio against <code>plainto_tsquery(\'english\', \'engineer\')</code>, best first then handle.',
      starter: '',
      solution: `select handle,
       ts_rank(to_tsvector('english', bio), plainto_tsquery('english', 'engineer')) as rank
from profiles
order by rank desc, handle`,
      checkColumnNames: true,
      xp: 35,
    },
  ],
},

{
  id: 'regex',
  tier: 'Analytics',
  title: 'Regular expressions and pattern matching',
  summary: 'When LIKE is not enough and full-text search is too much.',
  seed: SEED_DOCS,
  body: `
    <p>Between <code>LIKE</code> and full-text search sits the regular expression: precise character-level matching, for things with a shape rather than a meaning — emails, codes, identifiers.</p>

    <h3>The operators</h3>
    <ul>
      <li><code>~</code> matches, case sensitive.</li>
      <li><code>~*</code> matches, case insensitive.</li>
      <li><code>!~</code> and <code>!~*</code> are their negations.</li>
    </ul>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select handle from profiles where bio ~* '^data';</code></pre>
    </div>

    <p>The pieces you will use most: <code>^</code> start, <code>$</code> end, <code>.</code> any character, <code>*</code> zero or more, <code>+</code> one or more, <code>?</code> optional, <code>[abc]</code> a set, <code>[^abc]</code> not in the set, <code>\\d</code> digit, <code>\\w</code> word character, <code>\\s</code> whitespace, <code>|</code> alternation, and <code>()</code> to group and capture.</p>

    <h3>Extracting rather than testing</h3>
    <p><code>regexp_replace(source, pattern, replacement, flags)</code> rewrites. The <code>'g'</code> flag replaces every occurrence rather than only the first.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select regexp_replace(bio, '[aeiou]', '', 'g') from profiles;</code></pre>
    </div>

    <p><code>substring(source from pattern)</code> returns the first match, or the first capture group if there is one.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select handle, substring(bio from '^(\\w+)') as first_word from profiles;</code></pre>
    </div>

    <p><code>regexp_split_to_table</code> splits text into rows, which is how you get word counts.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select word, count(*) as n
from profiles, regexp_split_to_table(lower(bio), '\\s+') as word
group by word
order by n desc, word
limit 5;</code></pre>
    </div>

    <div class="note"><strong>Regex does not use an ordinary index</strong> and is evaluated per row. On a large table, prefer full-text search for prose and a proper column for anything you filter on often. A regex over ten million rows is a sequential scan every time.</div>
  `,
  exercises: [
    {
      id: 're-1',
      title: 'Anchored match',
      prompt: 'Return the <code>handle</code> of profiles whose <code>bio</code> starts with <code>Data</code>, case insensitively.',
      starter: '',
      solution: "select handle from profiles where bio ~* '^data'",
      xp: 25,
    },
    {
      id: 're-2',
      title: 'Alternation',
      prompt: 'Return the <code>handle</code> of profiles whose bio mentions either <code>engineer</code> or <code>designer</code>, case insensitively, sorted by handle.',
      starter: '',
      solution: "select handle from profiles where bio ~* 'engineer|designer' order by handle",
      xp: 25,
    },
    {
      id: 're-3',
      title: 'Extract the first word',
      prompt: 'Return <code>handle</code> and the first word of the bio as <code>first_word</code>, sorted by handle.',
      starter: '',
      solution: `select handle, substring(bio from '^(\\w+)') as first_word from profiles order by handle`,
      checkColumnNames: true,
      xp: 30,
    },
    {
      id: 're-4',
      title: 'Replace every match',
      prompt: 'Return <code>handle</code> and the bio with every digit removed, as <code>clean</code>. Use the global flag.',
      starter: '',
      solution: `select handle, regexp_replace(bio, '\\d', '', 'g') as clean from profiles`,
      checkColumnNames: true,
      xp: 30,
    },
    {
      id: 're-5',
      title: 'Split into words',
      prompt: 'Return the 5 most common lowercase words across all bios, as <code>word</code> and <code>n</code>, splitting on whitespace. Most frequent first, then word A→Z.',
      starter: '',
      solution: `select word, count(*) as n
from profiles, regexp_split_to_table(lower(bio), '\\s+') as word
group by word
order by n desc, word
limit 5`,
      checkColumnNames: true,
      xp: 35,
    },
  ],
},

/* ============================== TIER VI ============================== */

{
  id: 'indexes',
  tier: 'Expert',
  title: 'Indexes and when each one wins',
  summary: 'An index is a second copy of your data, organised for finding things. It is not free.',
  seed: SEED_EVENTS,
  body: `
    <p>Without an index, finding rows means reading the whole table. An index is a separate structure that lets the database jump straight to the rows it needs.</p>
    <p>The cost is real: every index makes writes slower and takes disk space, because it must be updated on every insert, update and delete. Indexing everything is as wrong as indexing nothing.</p>
    <p>This stage's <code>events</code> table has 20,000 rows and an index on <code>kind</code>.</p>

    <h3>The index types</h3>
    <ul>
      <li><strong>B-tree</strong> — the default, and right for almost everything. Handles <code>=</code>, <code>&lt;</code>, <code>&gt;</code>, <code>BETWEEN</code>, <code>ORDER BY</code>, and <code>LIKE 'prefix%'</code>.</li>
      <li><strong>Hash</strong> — equality only. B-tree does that too, so this is rarely worth choosing.</li>
      <li><strong>GIN</strong> — for values containing many searchable parts: <code>jsonb</code>, arrays, <code>tsvector</code>. This is the index that makes full-text search and <code>@&gt;</code> fast.</li>
      <li><strong>GiST</strong> — geometric and range types, nearest-neighbour searches.</li>
      <li><strong>BRIN</strong> — tiny index for huge tables where rows are physically ordered by the column, typically an append-only timestamp.</li>
    </ul>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>create index events_at_idx on events (at);
create index events_payload_idx on events using gin (payload);</code></pre>
    </div>

    <h3>Composite indexes and column order</h3>
    <p>An index on <code>(a, b)</code> helps queries filtering on <code>a</code>, or on <code>a</code> and <code>b</code> — but not on <code>b</code> alone. Think of a phone book sorted by surname then first name: useless for finding every "Priya".</p>
    <p>Put the column you filter by equality first, and the range column second.</p>

    <h3>Partial indexes</h3>
    <p>Index only the rows you actually query. Far smaller, and cheaper to maintain.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>create index events_purchases_idx on events (at) where kind = 'purchase';</code></pre>
    </div>

    <h3>The mistake that silently disables an index</h3>
    <p>Wrapping an indexed column in a function stops the index being usable, because the index stores <code>kind</code>, not <code>lower(kind)</code>.</p>

    <div class="example">
      <p class="example-label">Cannot use the index on kind</p>
      <pre><code>select * from events where lower(kind) = 'purchase';</code></pre>
    </div>

    <p>Either query the column directly, or build an <strong>expression index</strong> on <code>lower(kind)</code> so the stored form matches what you ask for.</p>

    <div class="note"><strong>Rules that hold up:</strong> index your foreign keys, index what you filter and join on, do not index tiny tables, and check with <code>EXPLAIN</code> rather than assuming. An unused index is pure cost.</div>
  `,
  exercises: [
    {
      id: 'idx-1',
      title: 'Create an index',
      prompt: 'Create a B-tree index named <code>events_at_idx</code> on the <code>at</code> column of <code>events</code>.',
      starter: '',
      solution: 'create index events_at_idx on events (at)',
      check: "select indexname from pg_indexes where tablename = 'events' order by indexname",
      xp: 25,
    },
    {
      id: 'idx-2',
      title: 'A GIN index for JSON',
      prompt: 'Create a GIN index named <code>events_payload_idx</code> on the <code>payload</code> column.',
      starter: '',
      solution: 'create index events_payload_idx on events using gin (payload)',
      check: "select indexname from pg_indexes where tablename = 'events' order by indexname",
      xp: 30,
      explain: 'GIN is what makes containment operators like @> fast on jsonb.',
    },
    {
      id: 'idx-3',
      title: 'A partial index',
      prompt: 'Create an index named <code>events_purchase_idx</code> on <code>at</code>, covering only rows where <code>kind</code> is <code>purchase</code>.',
      starter: '',
      solution: "create index events_purchase_idx on events (at) where kind = 'purchase'",
      check: "select indexname from pg_indexes where tablename = 'events' order by indexname",
      xp: 30,
    },
    {
      id: 'idx-4',
      title: 'Write a query the index can use',
      prompt: 'Count the <code>purchase</code> events, returning one column named <code>n</code>. There is already an index on <code>kind</code> — write the filter so the planner can actually use it.',
      starter: "select count(*)::int as n from events where lower(kind) = 'purchase'",
      solution: "select count(*)::int as n from events where kind = 'purchase'",
      checkColumnNames: true,
      planMustNotMatch: 'Seq Scan',
      planHint: 'Do not wrap the indexed column in a function — compare it directly.',
      xp: 35,
      explain: 'The starter query returns the same rows but cannot use the index, because the index stores kind, not lower(kind).',
    },
  ],
},

{
  id: 'explain',
  tier: 'Expert',
  title: 'EXPLAIN and query tuning',
  summary: 'Stop guessing why a query is slow. Ask the planner what it is doing.',
  seed: SEED_EVENTS,
  body: `
    <p><code>EXPLAIN</code> shows the plan the database intends to use. <code>EXPLAIN ANALYZE</code> actually runs the query and reports what really happened, which is what you usually want.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>explain analyze
select * from events where kind = 'purchase';</code></pre>
    </div>

    <div class="note"><strong><code>EXPLAIN ANALYZE</code> executes the query.</strong> On an <code>UPDATE</code> or <code>DELETE</code> it really changes your data. Wrap it in <code>BEGIN ... ROLLBACK</code> when the statement writes.</div>

    <h3>Reading the output</h3>
    <p>Plans are trees, printed with the outermost node first and children indented below. Read from the most-indented lines outward — those run first.</p>
    <p>Each node reports <code>cost=start..total</code> in arbitrary units, <code>rows</code> the planner <em>expected</em>, and with <code>ANALYZE</code> the <code>actual time</code> and actual rows.</p>

    <h3>The nodes you will see</h3>
    <ul>
      <li><strong>Seq Scan</strong> — read the whole table. Fine on small tables or when you want most rows; a warning sign on a large table with a selective filter.</li>
      <li><strong>Index Scan</strong> — walk the index, fetch matching rows. Good for few rows.</li>
      <li><strong>Bitmap Heap Scan</strong> — collect matches in the index first, then read the table in physical order. Good for a medium number of rows.</li>
      <li><strong>Nested Loop</strong> — for each row on one side, look up the other. Great when one side is tiny, terrible when both are large.</li>
      <li><strong>Hash Join</strong> — build a hash table from the smaller side. The usual choice for big unsorted joins.</li>
      <li><strong>Merge Join</strong> — both inputs sorted, walked in step. Good when the sort is already there.</li>
    </ul>

    <h3>What to look for</h3>
    <p>The single most useful signal is a <strong>large gap between expected and actual rows</strong>. The planner chooses strategies based on its estimates; when the estimate is wrong by orders of magnitude, it picks badly. That usually means statistics are stale, and <code>ANALYZE tablename</code> fixes it.</p>
    <p>After that, look for a Seq Scan on a big table with a selective filter (a missing index), a Nested Loop over many rows (a bad estimate), and any Sort spilling to disk (needs more <code>work_mem</code>, or an index that provides the order).</p>

    <p><code>explain (analyze, buffers, format text)</code> adds how many blocks were read from cache versus disk.</p>
  `,
  exercises: [
    {
      id: 'exp-1',
      title: 'Look at a plan',
      prompt: 'Run <code>EXPLAIN</code> on a query selecting all events where <code>kind</code> is <code>purchase</code>. Any valid EXPLAIN of that query passes.',
      starter: '',
      solution: "explain select * from events where kind = 'purchase'",
      xp: 25,
      explain: 'The rows the plan estimates come from the statistics ANALYZE collected on the table.',
    },
    {
      id: 'exp-2',
      title: 'Refresh the statistics',
      prompt: 'Run <code>ANALYZE</code> on the <code>events</code> table so the planner has fresh statistics.',
      starter: '',
      solution: 'analyze events',
      check: "select relname from pg_stat_user_tables where relname = 'events'",
      xp: 25,
    },
    {
      id: 'exp-3',
      title: 'Make a slow query fast',
      prompt: 'Return <code>user_id</code> and a count as <code>n</code> for events of kind <code>purchase</code>, grouped by user, ordered by <code>user_id</code>. The plan must not contain a sequential scan.',
      starter: '',
      solution: "select user_id, count(*)::int as n from events where kind = 'purchase' group by user_id order by user_id",
      checkColumnNames: true,
      planMustNotMatch: 'Seq Scan',
      planHint: 'Filter on the indexed column directly.',
      xp: 35,
    },
  ],
},

{
  id: 'plpgsql',
  tier: 'Expert',
  title: 'Functions and stored procedures',
  summary: 'Put logic inside the database when it belongs to the data, not to one application.',
  seed: SEED_SHOP,
  body: `
    <p>A function takes arguments, runs a body, and returns a value. Postgres can write them in plain SQL or in <strong>PL/pgSQL</strong>, its procedural language with variables, conditionals and loops.</p>

    <h3>A plain SQL function</h3>
    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>create function order_total(cid int) returns numeric
language sql stable as $$
  select coalesce(sum(total), 0) from orders where customer_id = cid;
$$;</code></pre>
    </div>

    <p>The <code>$$ ... $$</code> is dollar quoting — it lets the body contain single quotes without escaping them.</p>

    <h3>A PL/pgSQL function</h3>
    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>create function band(amount numeric) returns text
language plpgsql immutable as $$
begin
  if amount &gt;= 2000 then return 'large';
  elsif amount &gt;= 1000 then return 'medium';
  else return 'small';
  end if;
end;
$$;</code></pre>
    </div>

    <p>PL/pgSQL adds <code>declare</code> for variables, <code>if/elsif/else</code>, <code>loop</code>, <code>for ... in select</code>, and exception handling with <code>begin ... exception when ... end</code>.</p>

    <h3>Volatility matters</h3>
    <ul>
      <li><code>IMMUTABLE</code> — same arguments always give the same result. Can be used in an index expression.</li>
      <li><code>STABLE</code> — consistent within one statement; may read the database.</li>
      <li><code>VOLATILE</code> — the default; may do anything, including writing.</li>
    </ul>
    <p>Labelling correctly lets the planner cache and reorder calls. Labelling wrongly causes real bugs, so when unsure, leave it volatile.</p>

    <h3>Functions versus procedures</h3>
    <p>A <strong>function</strong> returns a value and is called inside a query. A <strong>procedure</strong> returns nothing, is called with <code>CALL</code>, and — the reason it exists — can manage transactions with <code>COMMIT</code> and <code>ROLLBACK</code> inside its body.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>create procedure archive_cancelled() language plpgsql as $$
begin
  delete from orders where status = 'cancelled';
end;
$$;

call archive_cancelled();</code></pre>
    </div>

    <div class="note"><strong>Use them sparingly.</strong> Logic in the database is harder to version, test and review than logic in your application. Good candidates: rules that must hold no matter who writes, and operations that would otherwise drag a lot of data over the network.</div>
  `,
  exercises: [
    {
      id: 'fn-1',
      title: 'A SQL function',
      prompt: 'Create a function <code>order_total(cid int)</code> returning <code>numeric</code>, in language <code>sql</code>, giving the sum of that customer\'s order totals, or 0 if none.',
      starter: '',
      solution: `create function order_total(cid int) returns numeric
language sql stable as $$
  select coalesce(sum(total), 0) from orders where customer_id = cid;
$$`,
      check: 'select id, order_total(id) as total from customers order by id',
      xp: 30,
    },
    {
      id: 'fn-2',
      title: 'Branching in PL/pgSQL',
      prompt: 'Create a function <code>band(amount numeric)</code> returning <code>text</code> in <code>plpgsql</code>: <code>large</code> at 2000 or above, <code>medium</code> at 1000 or above, otherwise <code>small</code>.',
      starter: '',
      solution: `create function band(amount numeric) returns text
language plpgsql immutable as $$
begin
  if amount >= 2000 then return 'large';
  elsif amount >= 1000 then return 'medium';
  else return 'small';
  end if;
end;
$$`,
      check: 'select id, band(total) as b from orders order by id',
      xp: 35,
    },
    {
      id: 'fn-3',
      title: 'A function returning rows',
      prompt: 'Create a function <code>big_orders(min_total numeric)</code> returning <code>setof orders</code>, in language <code>sql</code>, selecting orders whose total is at or above the argument.',
      starter: '',
      solution: `create function big_orders(min_total numeric) returns setof orders
language sql stable as $$
  select * from orders where total >= min_total;
$$`,
      check: 'select id, total from big_orders(1000) order by id',
      xp: 35,
    },
    {
      id: 'fn-4',
      title: 'A procedure',
      prompt: 'Create a procedure <code>archive_cancelled()</code> in <code>plpgsql</code> that deletes every order with status <code>cancelled</code>, then call it.',
      starter: '',
      solution: `create procedure archive_cancelled() language plpgsql as $$
begin
  delete from orders where status = 'cancelled';
end;
$$;
call archive_cancelled()`,
      check: 'select id, status from orders order by id',
      xp: 35,
    },
  ],
},

{
  id: 'triggers',
  tier: 'Expert',
  title: 'Triggers',
  summary: 'Run code automatically whenever data changes. Powerful, and easy to regret.',
  seed: SEED_SHOP,
  body: `
    <p>A trigger connects a function to a table event. Whenever a row is inserted, updated or deleted, the function runs.</p>
    <p>It takes two steps: a trigger function returning the special type <code>trigger</code>, then the trigger that binds it to a table.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>create function stamp_changed() returns trigger
language plpgsql as $$
begin
  new.changed_at := now();
  return new;
end;
$$;

create trigger orders_stamp
before update on orders
for each row execute function stamp_changed();</code></pre>
    </div>

    <h3>Inside a trigger function</h3>
    <ul>
      <li><code>NEW</code> — the incoming row. Available on insert and update.</li>
      <li><code>OLD</code> — the previous row. Available on update and delete.</li>
      <li><code>TG_OP</code> — the string <code>INSERT</code>, <code>UPDATE</code> or <code>DELETE</code>.</li>
    </ul>

    <h3>BEFORE versus AFTER</h3>
    <p><strong>BEFORE</strong> runs before the write, so modifying <code>NEW</code> changes what gets stored — this is how you fill in defaults or normalise values. Returning <code>NULL</code> cancels the operation entirely.</p>
    <p><strong>AFTER</strong> runs once the row is written, so the change is guaranteed. Use it for audit logs and for updating other tables. Its return value is ignored.</p>

    <h3>ROW versus STATEMENT</h3>
    <p><code>FOR EACH ROW</code> fires once per affected row. <code>FOR EACH STATEMENT</code> fires once per statement regardless of how many rows changed — much cheaper when you only need to know that something happened.</p>

    <p>A <code>WHEN</code> clause avoids firing at all when nothing relevant changed:</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>create trigger only_on_status
after update on orders
for each row
when (old.status is distinct from new.status)
execute function log_status();</code></pre>
    </div>

    <p><code>IS DISTINCT FROM</code> rather than <code>&lt;&gt;</code>, because it handles <code>NULL</code> correctly.</p>

    <div class="note"><strong>Why triggers get a bad reputation:</strong> they act at a distance. Someone debugging an unexpected change sees no cause in the application code. Keep them few, keep them small, and prefer a constraint or a default when one would do the job.</div>
  `,
  exercises: [
    {
      id: 'trg-1',
      title: 'Normalise on write',
      prompt: 'Add a <code>BEFORE INSERT OR UPDATE</code> row trigger on <code>customers</code> named <code>lower_email</code>, using a function <code>lower_email_fn()</code> that lowercases <code>new.email</code>. Then insert a customer named <code>Test User</code> with email <code>MIXED@Example.COM</code>.',
      starter: '',
      solution: `create function lower_email_fn() returns trigger language plpgsql as $$
begin
  new.email := lower(new.email);
  return new;
end;
$$;
create trigger lower_email before insert or update on customers
for each row execute function lower_email_fn();
insert into customers (name, email) values ('Test User', 'MIXED@Example.COM')`,
      check: 'select name, email from customers order by id',
      xp: 35,
    },
    {
      id: 'trg-2',
      title: 'An audit log',
      prompt: 'Create a table <code>order_audit</code> with <code>order_id int</code> and <code>old_status text</code> and <code>new_status text</code>. Add an <code>AFTER UPDATE</code> row trigger on <code>orders</code> named <code>audit_status</code> that records the change. Then update order 5 to <code>shipped</code>.',
      starter: '',
      solution: `create table order_audit (order_id int, old_status text, new_status text);
create function audit_status_fn() returns trigger language plpgsql as $$
begin
  insert into order_audit (order_id, old_status, new_status)
  values (old.id, old.status, new.status);
  return null;
end;
$$;
create trigger audit_status after update on orders
for each row execute function audit_status_fn();
update orders set status = 'shipped' where id = 5`,
      check: 'select order_id, old_status, new_status from order_audit order by order_id',
      xp: 40,
    },
    {
      id: 'trg-3',
      title: 'Fire only when it matters',
      prompt: 'Create a table <code>status_log</code> with a single column <code>note text</code>. Add an <code>AFTER UPDATE</code> row trigger on <code>orders</code> named <code>only_status</code> with a <code>WHEN</code> clause firing only if the status actually changed, inserting the new status into <code>status_log</code>. Then set every order\'s <code>total</code> to itself (no status change), and separately set order 1 to <code>delivered</code>.',
      starter: '',
      solution: `create table status_log (note text);
create function status_log_fn() returns trigger language plpgsql as $$
begin
  insert into status_log (note) values (new.status);
  return null;
end;
$$;
create trigger only_status after update on orders
for each row when (old.status is distinct from new.status)
execute function status_log_fn();
update orders set total = total;
update orders set status = 'delivered' where id = 1`,
      check: 'select count(*)::int as logged from status_log',
      xp: 40,
      explain: 'Only one row was logged. The WHEN clause stopped the no-op update from firing the trigger at all.',
    },
  ],
},

{
  id: 'security',
  tier: 'Expert',
  title: 'Roles, privileges and row-level security',
  summary: 'Who may read what, enforced by the database rather than by hope.',
  seed: SEED_SHOP,
  body: `
    <p>In Postgres a <strong>role</strong> is both a user and a group. A role with <code>LOGIN</code> can connect; roles can be granted to other roles to build a hierarchy.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>create role analyst;
grant select on customers to analyst;
grant select, insert, update on orders to analyst;</code></pre>
    </div>

    <p><code>REVOKE</code> takes privileges away. Privileges can be granted on tables, individual columns, schemas, functions and databases.</p>

    <div class="example">
      <p class="example-label">Column-level</p>
      <pre><code>grant select (id, name) on customers to analyst;</code></pre>
    </div>

    <h3>Row-level security</h3>
    <p>Privileges control which <em>tables</em> a role may touch. <strong>Row-level security</strong> controls which <em>rows</em>. It is how one table safely serves many tenants.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>alter table orders enable row level security;

create policy own_orders on orders
for select
using (customer_id = current_setting('app.customer_id')::int);</code></pre>
    </div>

    <p><code>USING</code> filters which rows are visible to reads. <code>WITH CHECK</code> restricts which rows may be written. A policy can apply to <code>ALL</code> or to a specific command.</p>

    <div class="note"><strong>Enabling RLS with no policy denies everything</strong> to non-owner roles. That is the safe default, but it surprises people who enable it and then find an empty table. Note also that table owners and superusers bypass RLS unless you add <code>FORCE ROW LEVEL SECURITY</code>.</div>

    <h3>SQL injection</h3>
    <p>Every serious breach in this area comes from building SQL by concatenating strings:</p>

    <div class="example">
      <p class="example-label">Never do this</p>
      <pre><code>"select * from users where email = '" + input + "'"</code></pre>
    </div>

    <p>An input of <code>' or '1'='1</code> returns every row. The fix is not escaping or filtering — it is <strong>parameterised queries</strong>, where the driver sends the SQL and the values separately so a value can never be parsed as syntax:</p>

    <div class="example">
      <p class="example-label">Do this</p>
      <pre><code>select * from users where email = $1;</code></pre>
    </div>

    <p>Inside PL/pgSQL, use <code>EXECUTE ... USING</code> for values, and <code>quote_ident</code> or <code>format(..., %I)</code> when an identifier genuinely must be dynamic.</p>
  `,
  exercises: [
    {
      id: 'sec-1',
      title: 'Create a role',
      prompt: 'Create a role named <code>analyst</code>, then grant it <code>SELECT</code> on <code>customers</code>.',
      starter: '',
      solution: 'create role analyst; grant select on customers to analyst',
      check: `select grantee, privilege_type from information_schema.role_table_grants
              where grantee = 'analyst' and table_name = 'customers'
              order by privilege_type`,
      xp: 30,
    },
    {
      id: 'sec-2',
      title: 'Several privileges',
      prompt: 'Create a role <code>writer</code> and grant it <code>SELECT</code>, <code>INSERT</code> and <code>UPDATE</code> on <code>orders</code>.',
      starter: '',
      solution: 'create role writer; grant select, insert, update on orders to writer',
      check: `select privilege_type from information_schema.role_table_grants
              where grantee = 'writer' and table_name = 'orders'
              order by privilege_type`,
      xp: 30,
    },
    {
      id: 'sec-3',
      title: 'Turn on row-level security',
      prompt: 'Enable row-level security on <code>orders</code>, then create a policy named <code>own_orders</code> for <code>SELECT</code> using the condition <code>customer_id = 1</code>.',
      starter: '',
      solution: `alter table orders enable row level security;
create policy own_orders on orders for select using (customer_id = 1)`,
      check: `select polname, polcmd from pg_policy p
              join pg_class c on c.oid = p.polrelid
              where c.relname = 'orders' order by polname`,
      xp: 35,
    },
    {
      id: 'sec-4',
      title: 'A write-restricting policy',
      prompt: 'Create a policy named <code>only_pending</code> on <code>orders</code> for <code>INSERT</code> with a check that <code>status = \'pending\'</code>.',
      starter: '',
      solution: "create policy only_pending on orders for insert with check (status = 'pending')",
      check: `select polname from pg_policy p join pg_class c on c.oid = p.polrelid
              where c.relname = 'orders' order by polname`,
      xp: 35,
      explain: 'USING filters what can be read; WITH CHECK constrains what can be written.',
    },
  ],
},

{
  id: 'partitioning',
  tier: 'Expert',
  title: 'Partitioning and generated columns',
  summary: 'Split one enormous table into manageable pieces, and let the database compute columns for you.',
  seed: SEED_SHOP,
  body: `
    <p>Past a certain size, one table becomes awkward: indexes stop fitting in memory, and deleting old data means an expensive <code>DELETE</code> over millions of rows. <strong>Declarative partitioning</strong> splits it into child tables that Postgres treats as one.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>create table readings (
  id      serial,
  taken_on date not null,
  value   numeric not null
) partition by range (taken_on);

create table readings_2025 partition of readings
  for values from ('2025-01-01') to ('2026-01-01');

create table readings_2026 partition of readings
  for values from ('2026-01-01') to ('2027-01-01');</code></pre>
    </div>

    <p>You still write <code>select * from readings</code>. The planner uses the <code>WHERE</code> clause to skip partitions that cannot contain matching rows — <strong>partition pruning</strong>, which is where the speed comes from.</p>

    <p>The real prize is maintenance: dropping a year of data becomes <code>drop table readings_2025</code>, which is instant, rather than a <code>DELETE</code> that rewrites the table.</p>

    <h3>The three strategies</h3>
    <ul>
      <li><code>RANGE</code> — dates and numeric ranges. The common case.</li>
      <li><code>LIST</code> — a fixed set of values, like region or tenant.</li>
      <li><code>HASH</code> — even distribution when no natural key exists.</li>
    </ul>

    <div class="note"><strong>The partition key must be part of every unique constraint,</strong> including the primary key. That is why the example above uses a bare <code>serial</code> rather than <code>serial primary key</code> — a primary key on <code>id</code> alone is not allowed on a table partitioned by <code>taken_on</code>.</div>

    <h3>Generated columns</h3>
    <p>A generated column is computed from other columns and stored automatically. You cannot write to it.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>create table lines (
  qty    int not null,
  price  numeric(8,2) not null,
  amount numeric(10,2) generated always as (qty * price) stored
);</code></pre>
    </div>

    <p>This is the right way to store a derived value: the database keeps it correct on every write, so it can never drift from its inputs the way a trigger-maintained or application-maintained column can. It is also the standard way to hold a <code>tsvector</code> for full-text search.</p>
  `,
  exercises: [
    {
      id: 'part-1',
      title: 'A partitioned table',
      prompt: 'Create a table <code>readings</code> with <code>id serial</code>, <code>taken_on date not null</code> and <code>value numeric not null</code>, partitioned by range on <code>taken_on</code>.',
      starter: '',
      solution: `create table readings (
  id serial,
  taken_on date not null,
  value numeric not null
) partition by range (taken_on)`,
      check: `select column_name from information_schema.columns
              where table_name = 'readings' order by ordinal_position`,
      xp: 30,
    },
    {
      id: 'part-2',
      title: 'Add the partitions',
      prompt: 'Create the table <code>readings</code> partitioned by range on <code>taken_on</code> as before, then add two partitions: <code>readings_2025</code> covering 2025, and <code>readings_2026</code> covering 2026.',
      starter: '',
      solution: `create table readings (
  id serial,
  taken_on date not null,
  value numeric not null
) partition by range (taken_on);
create table readings_2025 partition of readings for values from ('2025-01-01') to ('2026-01-01');
create table readings_2026 partition of readings for values from ('2026-01-01') to ('2027-01-01')`,
      check: `select c.relname from pg_class c
              join pg_inherits i on i.inhrelid = c.oid
              order by c.relname`,
      xp: 35,
    },
    {
      id: 'part-3',
      title: 'A generated column',
      prompt: 'Create a table <code>lines</code> with <code>qty int not null</code>, <code>price numeric(8,2) not null</code>, and <code>amount numeric(10,2)</code> generated always as <code>qty * price</code>, stored. Then insert a row with qty 3 and price 250.00.',
      starter: '',
      solution: `create table lines (
  qty int not null,
  price numeric(8,2) not null,
  amount numeric(10,2) generated always as (qty * price) stored
);
insert into lines (qty, price) values (3, 250.00)`,
      check: 'select qty, price, amount from lines',
      xp: 35,
      explain: 'You never supplied amount. The database computed and stored it, and it cannot drift from qty and price.',
    },
  ],
},

{
  id: 'patterns',
  tier: 'Expert',
  title: 'Analytics patterns that come up at work',
  summary: 'Funnels, retention, deduplication, sessions and gaps — the queries you will actually be asked for.',
  seed: SEED_SESSIONS,
  body: `
    <p>This stage is the payoff. Each pattern below is a real request you will get, and each is built from the pieces you already have.</p>
    <p>The <code>hits</code> table logs a user reaching a step: <code>landing</code>, <code>signup</code>, <code>trial</code>, <code>paid</code>. The <code>streaks</code> table holds a column of integers with gaps in it.</p>

    <h3>Funnel</h3>
    <p>How many users reached each step. Count distinct users per step, and the drop-off is the story.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>select step, count(distinct user_id) as users
from hits
group by step;</code></pre>
    </div>

    <h3>Deduplication</h3>
    <p>Keeping one row per group — usually the newest — is <code>row_number()</code> in a CTE, filtered to 1.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>with ranked as (
  select *, row_number() over (partition by user_id order by at desc) as rn
  from hits
)
select user_id, step, at from ranked where rn = 1;</code></pre>
    </div>

    <h3>Sessionization</h3>
    <p>Group events into sessions, starting a new one whenever the gap since the previous event exceeds a threshold. Two steps: flag the new sessions with <code>LAG</code>, then take a running sum of those flags to number them.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>with gaps as (
  select user_id, at,
         case when at - lag(at) over (partition by user_id order by at)
                   &gt; interval '30 minutes'
              then 1 else 0 end as is_new
  from hits
)
select user_id, at,
       sum(is_new) over (partition by user_id order by at) as session_no
from gaps;</code></pre>
    </div>

    <h3>Gaps and islands</h3>
    <p>Finding runs of consecutive values. The trick: subtract <code>row_number()</code> from the value. Within a consecutive run that difference is constant, so grouping by it gives you the islands.</p>

    <div class="example">
      <p class="example-label">Example</p>
      <pre><code>with g as (
  select n, n - row_number() over (order by n) as grp
  from streaks
)
select min(n) as run_start, max(n) as run_end, count(*) as len
from g group by grp order by run_start;</code></pre>
    </div>

    <h3>Time to convert</h3>
    <p>Self-join or conditional aggregation gives the interval between two steps per user.</p>

    <div class="note"><strong>These five cover most analytical requests.</strong> Nearly every "can you pull..." question is one of them, or two of them stacked.</div>
  `,
  exercises: [
    {
      id: 'pat-1',
      title: 'Build a funnel',
      prompt: 'Return each <code>step</code> and the number of distinct users who reached it as <code>users</code>, ordered by <code>users</code> descending then step.',
      starter: '',
      solution: 'select step, count(distinct user_id) as users from hits group by step order by users desc, step',
      checkColumnNames: true,
      xp: 30,
    },
    {
      id: 'pat-2',
      title: 'One row per user',
      prompt: 'Return <code>user_id</code>, <code>step</code> and <code>at</code> for each user\'s most recent hit only, ordered by <code>user_id</code>.',
      starter: '',
      solution: `with ranked as (
  select user_id, step, at, row_number() over (partition by user_id order by at desc) as rn
  from hits
)
select user_id, step, at from ranked where rn = 1 order by user_id`,
      xp: 35,
    },
    {
      id: 'pat-3',
      title: 'Number the sessions',
      prompt: 'Return <code>user_id</code>, <code>at</code> and <code>session_no</code>, starting a new session when the gap since that user\'s previous hit exceeds 30 minutes. Number from 0 upward per user. Order by user_id then at.',
      starter: '',
      solution: `with gaps as (
  select user_id, at,
         case when at - lag(at) over (partition by user_id order by at) > interval '30 minutes'
              then 1 else 0 end as is_new
  from hits
)
select user_id, at,
       sum(is_new) over (partition by user_id order by at) as session_no
from gaps
order by user_id, at`,
      checkColumnNames: true,
      xp: 40,
    },
    {
      id: 'pat-4',
      title: 'Find the runs',
      prompt: 'On the <code>streaks</code> table, return each run of consecutive <code>n</code> values as <code>run_start</code>, <code>run_end</code> and <code>len</code>, ordered by <code>run_start</code>.',
      starter: '',
      solution: `with g as (
  select n, n - row_number() over (order by n) as grp from streaks
)
select min(n) as run_start, max(n) as run_end, count(*) as len
from g group by grp order by run_start`,
      checkColumnNames: true,
      xp: 40,
      explain: 'Value minus row number stays constant inside a consecutive run. That constant is the group key.',
    },
    {
      id: 'pat-5',
      title: 'Time to convert',
      prompt: 'For users who reached both <code>landing</code> and <code>paid</code>, return <code>user_id</code> and the interval between their first landing and their first paid, as <code>took</code>. Order by user_id.',
      starter: '',
      solution: `select user_id,
       min(at) filter (where step = 'paid') - min(at) filter (where step = 'landing') as took
from hits
group by user_id
having count(*) filter (where step = 'paid') > 0
order by user_id`,
      checkColumnNames: true,
      xp: 40,
    },
  ],
},

{
  id: 'dialects',
  tier: 'Expert',
  title: 'Where other databases differ',
  summary: 'You have learned Postgres. Here is what changes when the job uses something else.',
  seed: SEED_SHOP,
  body: `
    <p>The core — <code>SELECT</code>, joins, <code>GROUP BY</code>, subqueries, CTEs, window functions — is standard and transfers almost unchanged. The differences cluster in predictable places.</p>

    <h3>Identifier quoting and case</h3>
    <p>Postgres folds unquoted names to lowercase and uses double quotes for identifiers. MySQL uses backticks. SQL Server uses square brackets. Consistent lowercase names with underscores avoid the whole issue.</p>

    <h3>Limiting rows</h3>
    <ul>
      <li>Postgres, MySQL, SQLite: <code>LIMIT 10 OFFSET 20</code></li>
      <li>SQL Server: <code>OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY</code>, or <code>TOP 10</code></li>
      <li>Oracle: <code>FETCH FIRST 10 ROWS ONLY</code></li>
    </ul>

    <h3>Strings</h3>
    <p><code>||</code> concatenates in Postgres, SQLite and Oracle. MySQL needs <code>CONCAT()</code> — there <code>||</code> means OR by default. SQL Server uses <code>+</code>.</p>

    <h3>Auto-incrementing keys</h3>
    <ul>
      <li>Postgres: <code>serial</code> or <code>generated always as identity</code></li>
      <li>MySQL: <code>AUTO_INCREMENT</code></li>
      <li>SQLite: <code>INTEGER PRIMARY KEY AUTOINCREMENT</code></li>
      <li>SQL Server: <code>IDENTITY(1,1)</code></li>
    </ul>

    <h3>Upsert</h3>
    <p>Postgres and SQLite use <code>ON CONFLICT</code>. MySQL uses <code>ON DUPLICATE KEY UPDATE</code>. SQL Server and Oracle use <code>MERGE</code>. Postgres 15+ supports <code>MERGE</code> as well, which is the most portable choice.</p>

    <h3>Dates</h3>
    <p>This is the least portable area of all. <code>now()</code> in Postgres and MySQL, <code>GETDATE()</code> in SQL Server, <code>SYSDATE</code> in Oracle. Postgres has <code>interval</code> arithmetic and <code>date_trunc</code>; MySQL has <code>DATE_ADD</code> and <code>DATE_FORMAT</code>; SQL Server has <code>DATEADD</code> and <code>DATEPART</code>.</p>

    <h3>Types</h3>
    <p>SQLite is dynamically typed and will happily store text in an integer column. MySQL silently truncates in some configurations. Postgres, SQL Server and Oracle are strict. Test your assumptions when you move.</p>

    <h3>The analytics warehouses</h3>
    <p>BigQuery, Snowflake and Redshift are broadly Postgres-like for reading, and add their own extensions: <code>QUALIFY</code> for filtering window results without a CTE, <code>ARRAY_AGG</code> variations, and semi-structured access with dot notation. BigQuery uses backticks for table names and standard SQL otherwise.</p>

    <div class="note"><strong>What to remember:</strong> write standard SQL where you can, keep dialect-specific parts in as few places as possible, and never assume date handling ports cleanly. The exercises below are ordinary Postgres — the point of this stage is the reading.</div>
  `,
  exercises: [
    {
      id: 'dia-1',
      title: 'Portable limiting',
      prompt: 'Return the <code>id</code> and <code>total</code> of the 3 largest orders, biggest first, using the standard <code>FETCH FIRST</code> syntax rather than <code>LIMIT</code>.',
      starter: '',
      solution: 'select id, total from orders order by total desc fetch first 3 rows only',
      xp: 30,
      explain: 'FETCH FIRST is the SQL standard spelling and works in Postgres, Oracle and SQL Server.',
    },
    {
      id: 'dia-2',
      title: 'Portable concatenation',
      prompt: 'Return one column <code>label</code> per customer, the name then a space then the email in angle brackets, using <code>concat()</code> rather than <code>||</code>. For example: <code>Asha Menon &lt;asha@example.com&gt;</code>.',
      starter: '',
      solution: "select concat(name, ' <', email, '>') as label from customers",
      checkColumnNames: true,
      xp: 30,
    },
    {
      id: 'dia-3',
      title: 'Portable upsert',
      prompt: 'Use <code>MERGE</code> — the standard form, rather than <code>ON CONFLICT</code> — on <code>customers</code> matching <code>email</code> against <code>meera@example.com</code> with city <code>Nashik</code>: when matched, update the city.',
      starter: '',
      solution: `merge into customers c
using (values ('meera@example.com', 'Nashik')) as v(email, city)
on c.email = v.email
when matched then update set city = v.city`,
      check: 'select name, email, city from customers order by id',
      xp: 35,
    },
  ],
},

];

window.SQLQUEST_STAGES = STAGES;
