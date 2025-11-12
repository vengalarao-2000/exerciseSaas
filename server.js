const express = require('express');
const multer = require('multer');
const vision = require('@google-cloud/vision');

const app = express();

//serve the HTML content from same directory
app.use(express.static(__dirname));

//Configure multer such that it stores the uploaded image in RAM and send it Vision API for label detection.
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, //10MB file limit
    fileFilter: (req, file, cb) => {
        //if input is other than image return a callback.
        if (!file.mimetype.startsWith('image/')) return cb(new Error('Provide only image'));
        cb(null, true);
    }
});

//Call Vision API by passing the image uploaded by the user for label detection
const client = new vision.ImageAnnotatorClient();

app.post('/upload', upload.single('userInp'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: "No file uploaded" });

        //pass the image buffer created with multer to Vision API
        const [result] = await client.labelDetection(req.file.buffer);
        const labels = (result.labelAnnotations || []).map(l => ({
            description: l.description,
            score: l.score || 0
        }));
        //pass the labels in response
        res.json({ labels });
    }
    //this block will execute when there is an error in calling Vision API
    catch (err) {
        console.error(err);
        res.status(500).json({ error: "Vision API Call Failed" });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Listening on port ${PORT}`));