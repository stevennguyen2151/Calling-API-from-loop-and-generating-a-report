const axios = require('axios');
const XLSX = require('xlsx');
const fs = require('fs');
const config = require('./config');

function logger(message) {
  const timestamp = new Date().toISOString();
  const logMessage = `${timestamp} - ${message}`;
  console.log(logMessage);
  
  fs.appendFileSync('invitation-results.log', logMessage + '\n');
}

logger.info = logger;
logger.error = logger;

const userData1 = [
  {
    email: "xxx@gmail.com",
    displayName: "MULLLXXX",
    supplierCode: "XXXX"
  }
];

const API_CONFIG = {
  url: config.api.url,
  headers: {
    'Content-Type': 'application/json',
    'x-functions-key': config.api.functionKey
  },
  timeout: config.api.timeout
};

function createInvitationPayload(user) {
  return {
    "invitedUserEmailAddress": user.email.toLowerCase().trim(),
    "invitedUserDisplayName": `${user.displayName}`,
    "partnerCompany": user.supplierCode,
    "inviteRedirectUrl": config.emailTemplate.inviteRedirectUrl,
    "invitedUserMessageInfo": config.emailTemplate.invitedUserMessageInfo,
    "ccRecipient": config.emailTemplate.ccRecipient,
    "referrerEmail": config.emailTemplate.referrerEmail,
    "registeredApps": config.emailTemplate.registeredApps
  };
}

async function sendInvitation(user) {
  try {
    const payload = createInvitationPayload(user);
    
    logger.info(`Sending invitation to: ${user.email}`);
    logger.info(`Payload: ${JSON.stringify(payload, null, 2)}`);
    
    const response = await axios.post(API_CONFIG.url, payload, {
      headers: API_CONFIG.headers,
      timeout: API_CONFIG.timeout
    });
    
    logger.info(`Success invitation to ${user.email}. Status: ${response.status}`);
    logger.info(`Response: ${JSON.stringify(response.data, null, 2)}`);
    
    return {
      success: true,
      status: 'SENT',
      response: response.data,
      statusCode: response.status
    };
    
  } catch (error) {
    logger.error(`Error invitation to ${user.email}:`);
    logger.error(`Error: ${error.message}`);
    
    if (error.response) {
      logger.error(`Status: ${error.response.status}`);
      logger.error(`Response: ${JSON.stringify(error.response.data, null, 2)}`);
    }
    
    return {
      success: false,
      status: 'FAILED',
      error: error.message,
      statusCode: error.response ? error.response.status : 'NETWORK_ERROR'
    };
  }
}

function exportToExcel(results) {
  try {
    const excelData = results.map(result => ({
      'Email': result.user.email,
      'Display Name': result.user.displayName,
      'Supplier Code': result.user.supplierCode,
      'Status': result.apiResult.status,
      'Status Code': result.apiResult.statusCode,
      'Error Message': result.apiResult.error || '',
      'Timestamp': new Date().toISOString()
    }));
    
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Invitation Results');
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `invitation-results-${timestamp}.xlsx`;
    
    XLSX.writeFile(workbook, filename);
    
    logger.info(`Exported file: ${filename}`);
    return filename;
    
  } catch (error) {
    logger.error(`Error export Excel: ${error.message}`);
    throw error;
  }
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function processInvitations() {
  logger.info('Start sending invitations...');
  logger.info(`Total users: ${userData.length}`);
  
  const results = [];
  
  for (let i = 0; i < userData.length; i++) {
    const user = userData[i];
    
    logger.info(`\n--- Handle user ${i + 1}/${userData.length} ---`);
    
    const apiResult = await sendInvitation(user);
    
    results.push({
      user: user,
      apiResult: apiResult
    });
    
    if (i < userData.length - 1) {
      logger.info(`Wait ${config.delayBetweenRequests}ms before process next user...`);
      await delay(config.delayBetweenRequests);
    }
  }
  
  const successCount = results.filter(r => r.apiResult.success).length;
  const failedCount = results.filter(r => r.apiResult.success === false).length;
  
  logger.info('\n📊 === Summary Results ===');
  logger.info(`Success: ${successCount}`);
  logger.info(`Failed: ${failedCount}`);
  logger.info(`Total: ${results.length}`);
  
  try {
    const excelFile = exportToExcel(results);
    logger.info(`\n Exported file: ${excelFile}`);
  } catch (error) {
    logger.error('Error export Excel');
  }
  
  return results;
}

if (require.main === module) {
  processInvitations()
    .then(() => {
      logger.info(' Done!');
      process.exit(0);
    })
    .catch((error) => {
      logger.error(`Error: ${error.message}`);
      process.exit(1);
    });
}

module.exports = {
  processInvitations,
  sendInvitation,
  createInvitationPayload,
  exportToExcel
};
