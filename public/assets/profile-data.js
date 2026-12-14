// Build the investor-facing copy. The admin editor retains the original record.
function investorProfile(record) {
  const profile = { ...record };
  delete profile.U;
  const email = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
  const mobile = /(?<![\w\d])(?:(?:\+?91[ .-]?|0)?[6-9](?:[ .-]?\d){9})(?![\w\d])/g;
  for (const key of ['Q','S','G','AB','AC','AE','AG','AH','AS','AZ','BI','USE','BC','tagLabel']) {
    if (typeof profile[key] === 'string') {
      profile[key] = profile[key].replace(email, '').replace(mobile, '').trim();
    }
  }
  for (const key of ['N','O','BJ','AT']) {
    if (/^(?:mailto:|tel:|https?:\/\/(?:api\.whatsapp\.com|wa\.me)\/)/i.test(profile[key] || '')) delete profile[key];
  }
  return profile;
}
if (typeof module !== 'undefined') module.exports = investorProfile;
