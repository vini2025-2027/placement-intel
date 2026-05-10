require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.get('/api/jobs', async (req, res) => {
  const query = req.query.q || 'machine-learning';

  try {
    // Step 1: Submit scrape job
    const submitRes = await axios.post('https://api.anakin.io/v1/url-scraper', {
      url: `https://internshala.com/internships/${query}-internship`,
      country: 'us',
      useBrowser: true,
      generateJson: false
    }, {
      headers: {
        'Authorization': `Bearer ${process.env.ANAKIN_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('Submit response:', submitRes.data);
    const jobId = submitRes.data.jobId;

    // Step 2: Poll for result
    let result = null;
    for (let i = 0; i < 10; i++) {
      await new Promise(r => setTimeout(r, 3000));
      const pollRes = await axios.get(`https://api.anakin.io/v1/url-scraper/${jobId}`, {
        headers: {
          'Authorization': `Bearer ${process.env.ANAKIN_API_KEY}`
        }
      });
      console.log('Poll status:', pollRes.data.status);
      if (pollRes.data.status === 'completed') {
        result = pollRes.data;
        break;
      }
    }

    res.json({ success: true, query, data: result });

  } catch (err) {
    console.error('Error:', err.response?.data || err.message);
    res.status(500).json({ success: false, error: err.response?.data || err.message });
  }
});

app.listen(3000, () => console.log('✅ Server running on http://localhost:3000'));