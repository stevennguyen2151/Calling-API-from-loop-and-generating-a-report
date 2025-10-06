module.exports = {
  api: {
    url: "https://xxx.com/api/v1/",
    functionKey: "ukxxxxx",
    timeout: 30000 // 30 seconds
  },
  
  emailTemplate: {
    inviteRedirectUrl: "https://lxxx",
    invitedUserMessageInfo: "This is an automated message, please do not reply.",
    ccRecipient: "xxx",
    referrerEmail: "xxx",
    registeredApps: "xxx"
  },
  
  delayBetweenRequests: 5000, // 1 second delay
  logLevel: 'info'
};
