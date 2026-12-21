CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE COLLATE NOCASE NOT NULL,
  name TEXT NOT NULL,
  salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  building TEXT NOT NULL,
  floor TEXT NOT NULL,
  capacity INTEGER NOT NULL,
  type TEXT NOT NULL,
  quiet INTEGER NOT NULL DEFAULT 2,
  features TEXT NOT NULL DEFAULT '[]',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  room_id TEXT NOT NULL REFERENCES rooms(id),
  booking_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  duration INTEGER NOT NULL,
  people INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('upcoming','cancelled','checkedin')),
  code TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS booking_room_date ON bookings(room_id, booking_date, status);
CREATE INDEX IF NOT EXISTS booking_user_date ON bookings(user_id, booking_date);

INSERT OR IGNORE INTO rooms(id,name,building,floor,capacity,type,quiet,features,active,created_at) VALUES
('room-demo-01','Quiet Study Pod A','Demo Learning Commons','Level 1',1,'booth',3,'["Single seat","Power outlet","Low noise"]',1,datetime('now')),
('room-demo-02','Quiet Study Pod B','Demo Learning Commons','Level 1',1,'booth',3,'["Single seat","Power outlet","Low noise"]',1,datetime('now')),
('room-demo-03','Window Study Desk 1','Demo Learning Commons','Level 1',1,'desk',3,'["Window","Power outlet","Single seat"]',1,datetime('now')),
('room-demo-04','Window Study Desk 2','Demo Learning Commons','Level 1',1,'desk',3,'["Window","Power outlet","Single seat"]',1,datetime('now')),
('room-demo-05','Collaboration Room A','Demo Learning Commons','Level 2',4,'table',2,'["Whiteboard","Display","Power outlets"]',1,datetime('now')),
('room-demo-06','Collaboration Room B','Demo Learning Commons','Level 2',6,'table',2,'["Whiteboard","Display","Power outlets"]',1,datetime('now')),
('room-demo-07','Project Room C','Demo Learning Commons','Level 2',8,'table',1,'["Large display","Whiteboard","Power outlets"]',1,datetime('now')),
('room-demo-08','Reading Nook 1','Demo Learning Commons','Level 1',2,'sofa',3,'["Lounge seating","Reading lamp","Quiet area"]',1,datetime('now')),
('room-demo-09','Reading Nook 2','Demo Learning Commons','Level 1',2,'sofa',3,'["Lounge seating","Reading lamp","Quiet area"]',1,datetime('now')),
('room-demo-10','Team Table 1','Demo Student Center','Level 1',4,'table',1,'["Round table","Power outlets"]',1,datetime('now')),
('room-demo-11','Team Table 2','Demo Student Center','Level 1',4,'table',1,'["Round table","Power outlets"]',1,datetime('now')),
('room-demo-12','Focus Desk 1','Demo Student Center','Level 2',1,'desk',2,'["Individual desk","Power outlet"]',1,datetime('now'));
