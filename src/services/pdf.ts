import { jsPDF } from 'jspdf';
import { Token } from '../types';

export function generateTokenPDF(token: Token & { qrCode?: string; queuePosition?: number; estimatedTime?: string }) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [80, 150] // receipt printer format (80mm x 150mm)
  });

  const now = new Date(token.bookingTime);
  const formattedDate = now.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  const formattedTime = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });

  // 1. Draw decorative borders and header
  doc.setDrawColor(44, 62, 80);
  doc.setLineWidth(0.5);
  doc.rect(3, 3, 74, 144);
  
  // Outer decorative dotted line
  doc.setLineDashPattern([1, 1], 0);
  doc.rect(4, 4, 72, 142);
  doc.setLineDashPattern([], 0); // reset to solid

  // 2. Official Government Header
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(26, 37, 48);
  doc.text('GOVERNMENT OF INDIA', 40, 12, { align: 'center' });
  
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 110, 120);
  doc.text('PUBLIC SERVICE COUNTER', 40, 16, { align: 'center' });
  doc.text('Token Management System', 40, 20, { align: 'center' });

  // Divider line
  doc.setLineWidth(0.3);
  doc.line(8, 24, 72, 24);

  // 3. Service and Session details
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(50, 60, 70);
  doc.text(token.serviceName.toUpperCase(), 40, 29, { align: 'center' });
  
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`Session: ${token.sessionName} (${token.sessionName === 'Morning' ? '9 AM - 1 PM' : '2 PM - 5 PM'})`, 40, 34, { align: 'center' });

  // Divider line
  doc.line(15, 38, 65, 38);

  // 4. Token Number (Big Bold LED-style display)
  doc.setFont('Courier', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(239, 68, 68); // Red color
  doc.text(token.tokenNumber, 40, 48, { align: 'center' });

  // Reset font
  doc.setFont('Helvetica', 'normal');

  // 5. Citizen Profile
  doc.setFontSize(8);
  doc.setTextColor(80, 90, 100);
  doc.text(`Citizen Name:`, 10, 56);
  doc.setFont('Helvetica', 'bold');
  doc.setTextColor(30, 40, 50);
  doc.text(token.citizenName, 32, 56);

  doc.setFont('Helvetica', 'normal');
  doc.setTextColor(80, 90, 100);
  doc.text(`Govt ID:`, 10, 62);
  doc.setFont('Helvetica', 'bold');
  doc.setTextColor(30, 40, 50);
  // Mask government ID for privacy
  const maskedId = token.govId.replace(/\d(?=\d{4})/g, 'X');
  doc.text(maskedId, 32, 62);

  // Divider
  doc.line(8, 67, 72, 67);

  // 6. Queue Position and Wait Estimate
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(80, 90, 100);
  doc.text('Queue Position:', 10, 72);
  doc.setFont('Helvetica', 'bold');
  doc.setTextColor(26, 37, 48);
  doc.text(`${token.queuePosition ?? 'Calculating...'}`, 38, 72);

  doc.setFont('Helvetica', 'normal');
  doc.setTextColor(80, 90, 100);
  doc.text('Est. Waiting Time:', 10, 77);
  doc.setFont('Helvetica', 'bold');
  doc.setTextColor(26, 37, 48);
  doc.text(`${token.estimatedTime ?? 'Calculating...'}`, 38, 77);

  // 7. QR Code Image Embed
  if (token.qrCode) {
    try {
      doc.addImage(token.qrCode, 'PNG', 25, 83, 30, 30);
    } catch (e) {
      console.error('Failed to embed QR code into PDF', e);
    }
  }

  // Divider
  doc.line(8, 118, 72, 118);

  // 8. Timestamps and Footer
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(120, 130, 140);
  doc.text(`Date: ${formattedDate}`, 10, 123);
  doc.text(`Time: ${formattedTime}`, 10, 127);

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(44, 62, 80);
  doc.text('PLEASE REMAIN SEATED', 40, 135, { align: 'center' });
  doc.setFont('Helvetica', 'normal');
  doc.text('Your number will be called verbally.', 40, 139, { align: 'center' });

  // Save/Download PDF with token number filename
  doc.save(`token_${token.tokenNumber}.pdf`);
}
