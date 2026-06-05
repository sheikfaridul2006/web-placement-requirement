const { GoogleSpreadsheet } = require('google-spreadsheet');
const { JWT } = require('google-auth-library');

/**
 * Initialize JWT auth client and load Google Spreadsheet
 */
async function getSpreadsheet(config) {
  if (!config.spreadsheetId || !config.serviceAccountEmail || !config.privateKey) {
    throw new Error('Google Sheets credentials are incomplete. Please set Spreadsheet ID, Service Account Email, and Private Key.');
  }

  // Format private key (replace literal \n with actual newlines)
  const formattedKey = config.privateKey.replace(/\\n/g, '\n');

  const auth = new JWT({
    email: config.serviceAccountEmail,
    key: formattedKey,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const doc = new GoogleSpreadsheet(config.spreadsheetId, auth);
  await doc.loadInfo();
  return doc;
}

/**
 * Push all students from MongoDB to Google Sheet
 */
async function pushToSheet(students, config) {
  const doc = await getSpreadsheet(config);
  // Get first sheet, or create one if empty
  let sheet = doc.sheetsByIndex[0];
  if (!sheet) {
    sheet = await doc.addSheet({ title: 'Student Registry' });
  }

  // Define headers
  const headers = [
    'Registry ID',
    'Name',
    'Email',
    'Phone',
    'GPA',
    'Skills',
    'Portfolio URL',
    'Resume URL',
    'Resume Verified',
    'Placement Status',
    'Default Password'
  ];

  await sheet.setHeaderRow(headers);
  await sheet.clearRows(); // Clear existing content rows

  // Format student records for sheet rows
  const rows = students.map(student => ({
    'Registry ID': student.registryId || '',
    'Name': student.name || '',
    'Email': student.email || '',
    'Phone': student.phone || '',
    'GPA': student.gpa !== undefined ? student.gpa.toString() : '0.0',
    'Skills': Array.isArray(student.skills) ? student.skills.join(', ') : '',
    'Portfolio URL': student.portfolioUrl || '',
    'Resume URL': student.resumeUrl || '',
    'Resume Verified': student.resumeVerified ? 'TRUE' : 'FALSE',
    'Placement Status': student.placementStatus || 'Available',
    'Default Password': student.computedPassword || ''
  }));

  if (rows.length > 0) {
    await sheet.addRows(rows);
  }

  return {
    title: doc.title,
    sheetTitle: sheet.title,
    rowCount: rows.length
  };
}

/**
 * Pull student list from Google Sheet
 */
async function pullFromSheet(config) {
  const doc = await getSpreadsheet(config);
  const sheet = doc.sheetsByIndex[0];
  if (!sheet) {
    throw new Error('Google Sheet does not contain any sheets/tabs.');
  }

  const rows = await sheet.getRows();
  
  return rows.map(row => {
    // Map headers dynamically (handling potential spacing differences)
    const registryId = row.get('Registry ID') || row.get('registryid') || '';
    const name = row.get('Name') || row.get('name') || '';
    const email = row.get('Email') || row.get('email') || '';
    const phone = row.get('Phone') || row.get('phone') || '';
    const gpaStr = row.get('GPA') || row.get('gpa') || '0.0';
    const skillsStr = row.get('Skills') || row.get('skills') || '';
    const portfolioUrl = row.get('Portfolio URL') || row.get('portfolioUrl') || row.get('portfoliourl') || '';
    const resumeUrl = row.get('Resume URL') || row.get('resumeUrl') || row.get('resumeurl') || '';
    const resumeVerifiedStr = row.get('Resume Verified') || row.get('resumeVerified') || row.get('resumeverified') || 'FALSE';
    const placementStatus = row.get('Placement Status') || row.get('placementStatus') || row.get('placementstatus') || 'Available';

    const skills = skillsStr
      ? skillsStr.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    return {
      registryId: registryId.trim().toUpperCase(),
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      gpa: parseFloat(gpaStr) || 0.0,
      skills,
      portfolioUrl: portfolioUrl.trim(),
      resumeUrl: resumeUrl.trim(),
      resumeVerified: resumeVerifiedStr.toUpperCase() === 'TRUE',
      placementStatus: placementStatus.trim()
    };
  }).filter(s => s.registryId && s.name); // must have registryId and name
}

module.exports = {
  pushToSheet,
  pullFromSheet,
  getSpreadsheet
};
