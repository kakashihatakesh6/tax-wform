import os
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from reportlab.lib.colors import HexColor

def draw_w9_mock(c, width, height):
    # Draw Page border
    c.setStrokeColor(HexColor("#334155"))
    c.setLineWidth(1)
    c.rect(15, 15, width - 30, height - 30)

    # W-9 Header Area
    c.setFillColor(HexColor("#f8fafc"))
    c.rect(20, height - 100, width - 40, 80, fill=True, stroke=True)
    c.setFillColor(HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 16)
    c.drawString(30, height - 60, "Form W-9")
    c.setFont("Helvetica", 8)
    c.drawString(30, height - 78, "Request for Taxpayer Identification Number and Certification")
    c.setFont("Helvetica-Bold", 9)
    c.drawString(width - 160, height - 55, "Department of the Treasury")
    c.setFont("Helvetica", 8)
    c.drawString(width - 160, height - 67, "Internal Revenue Service")

    # Fields lines and descriptions
    c.setStrokeColor(HexColor("#0f172a"))
    c.setLineWidth(1)
    
    # 1. Name
    name_y = height - 135
    c.line(20, name_y, width - 20, name_y)
    c.setFont("Helvetica-Bold", 7)
    c.setFillColor(HexColor("#334155"))
    c.drawString(25, name_y + 12, "1. Name (as shown on your income tax return). Name is required on this line; do not leave blank.")
    
    # 2. Business Name
    biz_y = height - 175
    c.line(20, biz_y, width - 20, biz_y)
    c.drawString(25, biz_y + 12, "2. Business name/disregarded entity name, if different from above")

    # 3. Classifications
    class_y = height - 260
    c.line(20, class_y, width - 20, class_y)
    c.drawString(25, class_y + 70, "3. Check appropriate box for federal tax classification of the person whose name is entered on line 1.")
    
    # Class checkboxes
    c.rect(35, height - 215, 10, 10)
    c.setFont("Helvetica", 7)
    c.setFillColor(HexColor("#000000"))
    c.drawString(50, height - 212, "Individual/sole proprietor or single-member LLC")

    c.rect(35, height - 235, 10, 10)
    c.drawString(50, height - 232, "C Corporation")
    c.rect(180, height - 235, 10, 10)
    c.drawString(195, height - 232, "S Corporation")
    c.rect(320, height - 235, 10, 10)
    c.drawString(335, height - 232, "Partnership")

    # 5. Address
    addr_y = height - 315
    c.line(20, addr_y, width - 20, addr_y)
    c.setFont("Helvetica-Bold", 7)
    c.setFillColor(HexColor("#334155"))
    c.drawString(25, addr_y + 12, "5. Address (number, street, and apt. or suite no.)")

    # 6. City, State, ZIP
    city_y = height - 370
    c.line(20, city_y, width - 20, city_y)
    c.drawString(25, city_y + 12, "6. City, state, and ZIP code")

    # Part I Header
    part1_y = height - 415
    c.setFillColor(HexColor("#f1f5f9"))
    c.rect(20, part1_y, width - 40, 22, fill=True, stroke=True)
    c.setFillColor(HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 9)
    c.drawString(30, part1_y + 7, "Part I  Taxpayer Identification Number (TIN)")

    # SSN section
    c.setFont("Helvetica-Bold", 8)
    c.drawString(25, part1_y - 20, "Social Security Number (SSN)")
    # Draw SSN comb boxes (3 + 2 + 4 = 9 digits)
    ssn_x_start = 35
    box_w = 20
    box_h = 24
    for i in range(9):
        # Add gaps between groups
        offset = 0
        if i >= 3: offset += 10
        if i >= 5: offset += 10
        cx = ssn_x_start + (i * box_w) + offset
        c.rect(cx, part1_y - 50, box_w, box_h)
    
    # Dash indicators
    c.setFont("Helvetica-Bold", 10)
    c.drawString(ssn_x_start + 3 * box_w + 2, part1_y - 42, "-")
    c.drawString(ssn_x_start + 5 * box_w + 12, part1_y - 42, "-")

    # EIN section
    c.setFont("Helvetica-Bold", 8)
    c.drawString(width - 300, part1_y - 20, "Employer Identification Number (EIN)")
    ein_x_start = width - 290
    for i in range(9):
        offset = 0
        if i >= 2: offset += 12
        cx = ein_x_start + (i * box_w) + offset
        c.rect(cx, part1_y - 50, box_w, box_h)
    c.setFont("Helvetica-Bold", 10)
    c.drawString(ein_x_start + 2 * box_w + 4, part1_y - 42, "-")

    # Part II Header
    part2_y = height - 520
    c.setFillColor(HexColor("#f1f5f9"))
    c.rect(20, part2_y, width - 40, 22, fill=True, stroke=True)
    c.setFillColor(HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 9)
    c.drawString(30, part2_y + 7, "Part II  Certification")
    
    c.setFont("Helvetica", 7.5)
    c.drawString(25, part2_y - 20, "Under penalties of perjury, I certify that:")
    c.drawString(25, part2_y - 35, "1. The number shown on this form is my correct taxpayer identification number...")

    # Signatures lines
    sig_y = height - 650
    c.line(25, sig_y, width - 300, sig_y)
    c.setFont("Helvetica-Bold", 8)
    c.drawString(25, sig_y - 12, "Signature of U.S. Person")

    c.line(width - 250, sig_y, width - 50, sig_y)
    c.drawString(width - 250, sig_y - 12, "Date")


def draw_f1040_mock(c, width, height):
    # Draw Page border
    c.setStrokeColor(HexColor("#0f172a"))
    c.setLineWidth(1)
    c.rect(15, 15, width - 30, height - 30)

    # Form 1040 Header Area
    c.setFillColor(HexColor("#f8fafc"))
    c.rect(20, height - 100, width - 40, 80, fill=True, stroke=True)
    c.setFillColor(HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 16)
    c.drawString(30, height - 60, "Form 1040")
    c.setFont("Helvetica-Bold", 7.5)
    c.drawString(30, height - 78, "U.S. Individual Income Tax Return")
    c.setFont("Helvetica-Bold", 16)
    c.drawString(width - 100, height - 65, "2025")

    # Filing Status Checkboxes
    c.setFont("Helvetica-Bold", 8)
    c.drawString(25, height - 118, "Filing Status:")
    c.rect(100, height - 122, 10, 10)
    c.setFont("Helvetica", 7.5)
    c.drawString(115, height - 119, "Single")
    
    c.rect(170, height - 122, 10, 10)
    c.drawString(185, height - 119, "Married filing jointly")

    c.rect(280, height - 122, 10, 10)
    c.drawString(295, height - 119, "Married filing separately")

    # Personal info
    info_y = height - 165
    c.line(20, info_y, width - 20, info_y)
    c.line(width - 200, height - 125, width - 200, info_y) # Divider line for SSN
    c.setFont("Helvetica-Bold", 7)
    c.setFillColor(HexColor("#334155"))
    c.drawString(25, info_y + 12, "Your first name and middle initial")
    c.drawString(width - 195, info_y + 12, "Your Social Security Number")

    # Address lines
    addr_y = height - 210
    c.line(20, addr_y, width - 20, addr_y)
    c.drawString(25, addr_y + 12, "Home address (number and street). If you have a P.O. box, see instructions.")

    city_y = height - 255
    c.line(20, city_y, width - 20, city_y)
    c.drawString(25, city_y + 12, "City, town, or post office, state, and ZIP code.")

    # Income Grid Table Mock
    table_y = height - 580
    table_h = 280
    c.rect(20, table_y, width - 40, table_h)
    
    # Grid lines
    # Header line
    c.line(20, height - 340, width - 20, height - 340)
    c.setFillColor(HexColor("#f1f5f9"))
    c.rect(20, height - 340, width - 40, 40, fill=True, stroke=True)
    c.setFillColor(HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 9)
    c.drawString(30, height - 320, "Income Details")

    # Column dividers
    c.line(width - 180, height - 340, width - 180, table_y)
    c.line(width - 250, height - 340, width - 250, table_y)

    # Row 1 - Wages
    row1_y = height - 385
    c.line(20, row1_y, width - 20, row1_y)
    c.setFont("Helvetica", 8)
    c.drawString(25, row1_y + 15, "1a  Wages, salaries, tips, etc. Attach Form(s) W-2")
    c.drawString(width - 245, row1_y + 15, "1a")

    # Row 2 - Interest
    row2_y = height - 430
    c.line(20, row2_y, width - 20, row2_y)
    c.drawString(25, row2_y + 15, "2b  Taxable interest")
    c.drawString(width - 245, row2_y + 15, "2b")

    # Row 3 - Dividends
    row3_y = height - 475
    c.line(20, row3_y, width - 20, row3_y)
    c.drawString(25, row3_y + 15, "3b  Ordinary dividends")
    c.drawString(width - 245, row3_y + 15, "3b")

    # Row 4 - Total Income
    row4_y = height - 520
    c.line(20, row4_y, width - 20, row4_y)
    c.setFont("Helvetica-Bold", 8)
    c.drawString(25, row4_y + 15, "9  Total income. Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7, and 8")
    c.drawString(width - 245, row4_y + 15, "9")

    # Row 5 - AGI
    row5_y = height - 565
    c.line(20, row5_y, width - 20, row5_y)
    c.drawString(25, row5_y + 15, "11  Adjusted gross income")
    c.drawString(width - 245, row5_y + 15, "11")


def generate_templates(output_dir="demo"):
    os.makedirs(output_dir, exist_ok=True)
    width, height = letter # 612 x 792 points

    # Build W9
    w9_path = os.path.join(output_dir, "w9_template.pdf")
    c_w9 = canvas.Canvas(w9_path, pagesize=letter)
    draw_w9_mock(c_w9, width, height)
    c_w9.save()
    print(f"Generated {w9_path}")

    # Build 1040
    f1040_path = os.path.join(output_dir, "f1040_template.pdf")
    c_f1040 = canvas.Canvas(f1040_path, pagesize=letter)
    draw_f1040_mock(c_f1040, width, height)
    c_f1040.save()
    print(f"Generated {f1040_path}")

if __name__ == "__main__":
    generate_templates()
