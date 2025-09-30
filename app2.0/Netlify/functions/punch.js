const { GoogleSpreadsheet } = require('google-spreadsheet');
const { JWT } = require('google-auth-library');

const serviceAccountAuth = new JWT({
  email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
  key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

const SHEET_ID = '12WCpjJHWlxylAvCjltSeom14snGKDgJ0D09gONeFCJs';

exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const { employee, punchType, jobNumber, jobName } = JSON.parse(event.body);
    
    const doc = new GoogleSpreadsheet(SHEET_ID, serviceAccountAuth);
    await doc.loadInfo();
    
    let hoursSheet = doc.sheetsByTitle['Hours'];
    if (!hoursSheet) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ ok: false, error: 'Hours sheet not found' })
      };
    }
    
    const now = new Date();
    const timestamp = `${punchType}_${now.getTime()}`;
    const date = now.toDateString();
    const time = now.toLocaleTimeString();
    
    await hoursSheet.addRow({
      'timestamp': timestamp,
      'date': date,
      'time': time,
      'total_hours': '',
      'email': employee.email,
      'display_name': employee.name,
      'role': employee.role,
      'job_number': jobNumber || '',
      'job_name': jobName || ''
    });
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        message: `${punchType === 'in' ? 'Clocked in' : 'Clocked out'} successfully`,
        time: time,
        date: date,
        job: jobName || 'No job assigned'
      })
    };
    
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ ok: false, error: error.message })
    };
  }
};