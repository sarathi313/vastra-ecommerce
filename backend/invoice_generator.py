import io
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

def generate_order_invoice_pdf(order_data, order_items):
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    story = []
    styles = getSampleStyleSheet()

    # Title & Header
    header_style = ParagraphStyle(
        'InvoiceHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=24,
        textColor=colors.HexColor('#0a0a0c'),
        spaceAfter=6
    )
    subtitle_style = ParagraphStyle(
        'InvoiceSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=colors.HexColor('#d4af37'),
        spaceAfter=15
    )

    story.append(Paragraph("VASTRA LUXURY FASHION", header_style))
    story.append(Paragraph("Tax Invoice / Purchase Receipt", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#d4af37'), spaceAfter=15))

    # Order Info Table
    info_data = [
        [
            Paragraph(f"<b>Order ID:</b> #{order_data['order_number']}", styles['Normal']),
            Paragraph(f"<b>Order Date:</b> {order_data['created_at']}", styles['Normal'])
        ],
        [
            Paragraph(f"<b>Payment Method:</b> {order_data['payment_method']}", styles['Normal']),
            Paragraph(f"<b>Payment Status:</b> {order_data['payment_status']}", styles['Normal'])
        ]
    ]
    info_table = Table(info_data, colWidths=[270, 270])
    info_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#fbf9f5')),
        ('PADDING', (0,0), (-1,-1), 8),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(info_table)
    story.append(Spacer(1, 15))

    # Items Table
    table_data = [["Product", "Variant", "Qty", "Unit Price", "Total"]]
    for item in order_items:
        table_data.append([
            Paragraph(f"<b>{item['product_name']}</b><br/>Brand: {item['brand']}", styles['Normal']),
            f"Size: {item['size']} | {item['color']}",
            str(item['quantity']),
            f"Rs. {item['unit_price']:.2f}",
            f"Rs. {item['total_price']:.2f}"
        ])

    items_table = Table(table_data, colWidths=[200, 120, 40, 90, 90])
    items_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#0a0a0c')),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('ALIGN', (2,0), (-1,-1), 'CENTER'),
        ('PADDING', (0,0), (-1,-1), 8),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#e5e5e5')),
    ]))
    story.append(items_table)
    story.append(Spacer(1, 15))

    # Financial Summary
    summary_data = [
        ["Subtotal:", f"Rs. {order_data['subtotal']:.2f}"],
        ["Discount:", f"- Rs. {order_data['discount']:.2f}"],
        ["Coupon Discount:", f"- Rs. {order_data['coupon_discount']:.2f}"],
        ["Delivery Fee:", f"Rs. {order_data['delivery_fee']:.2f}"],
        ["Total Amount Paid:", f"Rs. {order_data['total_amount']:.2f}"]
    ]
    summary_table = Table(summary_data, colWidths=[380, 160])
    summary_table.setStyle(TableStyle([
        ('ALIGN', (0,0), (-1,-1), 'RIGHT'),
        ('FONTNAME', (0,-1), (-1,-1), 'Helvetica-Bold'),
        ('TEXTCOLOR', (0,-1), (-1,-1), colors.HexColor('#d4af37')),
        ('PADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(summary_table)

    story.append(Spacer(1, 30))
    story.append(Paragraph("Thank you for shopping with VASTRA! For queries, contact support@vastra.com", ParagraphStyle('Footer', parent=styles['Normal'], fontSize=9, textColor=colors.gray, alignment=1)))

    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue()
