// Mengimpor modul yang diperlukan
const http = require('http'); // Untuk membuat server HTTP
const express = require('express'); // Framework untuk menangani request dan routing
const fs = require('fs').promises; // Modul filesystem untuk operasi file secara asynchronous
const path = require('path'); // Modul untuk bekerja dengan path file
const socketIO = require('socket.io'); // Modul untuk komunikasi real-time menggunakan WebSocket

// Membuat instance aplikasi Express dan server HTTP
const app = express();
const server = http.createServer(app);
const io = socketIO(server); // Mengintegrasikan Socket.IO dengan server HTTP

const port = 3000; // Port server
const namaFile = path.join(__dirname, '/db/database.json'); // Path ke file database JSON

// Variable untuk menyimpan data JSON yang akan dimuat
let objekData;

// Middleware untuk melayani file statis
app.use(express.static(path.join(__dirname, 'public'))); // Folder public untuk file statis
app.use('/images', express.static(path.join(__dirname, 'db', 'foto'))); // Akses folder 'foto' melalui route '/images'
app.use('/videos', express.static(path.join(__dirname, 'db', 'video'))); // Akses folder 'video' melalui route '/videos'

// Route utama untuk melayani file index.html
app.get('/', (req, res) => {
    const filePath = path.join(__dirname, 'public', 'index.html'); // Path ke file HTML
    fs.readFile(filePath, 'utf8', (err, content) => { // Membaca file HTML
        if (err) {
            res.status(500).send('Internal Server Error'); // Kirim error jika gagal
        } else {
            res.status(200).send(content); // Kirim file HTML jika berhasil
        }
    });
});

// Event handler untuk koneksi Socket.IO
io.on('connection', async (socket) => {
    console.log('Client terhubung'); // Log saat client terhubung

    // Membaca dan mem-parsing file JSON saat koneksi dibuat
    try {
        objekData = JSON.parse(await fs.readFile(namaFile, 'utf8'));
    } catch (err) {
        console.error('Error reading JSON file:', err); // Log jika ada error saat membaca JSON
    }

    // Event: menerima data karakter dan mengirim daftar kata yang sesuai
    socket.on('word', (data) => {
        let titleWord = {};

        if (objekData[data]) { // Jika karakter ditemukan di objek data
            titleWord = {
                char: data, // Karakter input
                word: Object.keys(objekData[data]) // Daftar kata yang sesuai
            };
        } else { // Jika karakter tidak ditemukan
            titleWord = {
                char: data,
                word: []
            };
        }

        io.emit('word', titleWord); // Kirim hasil ke semua client
    });

    // Event: menerima data kata dan mengirim daftar kalimat yang sesuai
    socket.on('sentence', (data) => {
        let sentence = {};
        let kata = objekData[data['char']]; // Ambil data karakter

        if (kata[data['word']]) { // Jika kata ditemukan
            sentence = {
                char: data['char'], // Karakter input
                word: data['word'], // Kata input
                sentence: Object.keys(kata[data['word']]) // Daftar kalimat yang sesuai
            };
        } else { // Jika kata tidak ditemukan
            sentence = {
                char: data['char'],
                word: data['word'],
                sentence: []
            };
        }

        io.emit('sentence', sentence); // Kirim hasil ke semua client
    });

    // Event: menerima data kalimat dan mengirim informasi yang sesuai
    socket.on('information', (data) => {
        let information = {};

        let kata = objekData[data['char']]; // Ambil data karakter
        let kalimat = kata[data['word']]; // Ambil data kata

        if (kalimat[data['sentence']]) { // Jika kalimat ditemukan
            information = kalimat[data['sentence']]; // Ambil informasi yang sesuai
        }

        io.emit('information', information); // Kirim hasil ke semua client
    });

    // Event: menangani pemutusan koneksi client
    socket.on('disconnect', () => {
        console.log('Client terputus'); // Log saat client terputus
    });
});

// Memulai server
server.listen(port, () => {
    console.log(`Server berjalan di http://localhost:${port}`); // Log saat server mulai
});
