
import express from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import Product from "../models/Product.js";
import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";
import PDFDocument from "pdfkit";

const router = express.Router();

// Generate a downloadable PDF report
const createPDF = (res, filename, title, subtitle) => {
    const doc = new PDFDocument({
        size: "A4",
        layout: "landscape",
        margin: 40,
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
        "Content-Disposition",
        `attachment; filename="${filename}"`
    );

    doc.pipe(res);

    doc.fontSize(20)
        .fillColor("#003b73")
        .text("StarMarket", { align: "center" });

    doc.moveDown(0.5);

    doc.fontSize(16)
        .fillColor("#222222")
        .text(title, { align: "center" });

    doc.moveDown(0.3);

    doc.fontSize(9)
        .fillColor("#666666")
        .text(subtitle, { align: "center" });

    doc.moveDown(1.5);

    return doc;
};

// Draw a table inside a PDF
const drawPDFTable = (doc, columns, rows) => {
    const startX = 40;
    const rowHeight = 28;
    const pageBottom = doc.page.height - 40;

    const drawHeader = () => {
        let x = startX;
        const y = doc.y;

        doc.rect(
            startX,
            y,
            columns.reduce((sum, column) => sum + column.width, 0),
            rowHeight
        ).fill("#003b73");

        columns.forEach((column) => {
            doc.fillColor("#ffffff")
                .fontSize(9)
                .text(column.label, x + 5, y + 9, {
                    width: column.width - 10,
                    height: 15,
                });

            x += column.width;
        });

        doc.y = y + rowHeight;
    };

    drawHeader();

    rows.forEach((row, index) => {
        if (doc.y + rowHeight > pageBottom) {
            doc.addPage();
            doc.y = 40;
            drawHeader();
        }

        const y = doc.y;
        let x = startX;

        if (index % 2 === 0) {
            doc.rect(
                startX,
                y,
                columns.reduce((sum, column) => sum + column.width, 0),
                rowHeight
            ).fill("#f1f4f8");
        }

        columns.forEach((column) => {
            const value = String(row[column.key] ?? "N/A");

            doc.fillColor("#222222")
                .fontSize(8)
                .text(value, x + 5, y + 9, {
                    width: column.width - 10,
                    height: 15,
                    ellipsis: true,
                });

            x += column.width;
        });

        doc.y = y + rowHeight;
    });
};

// Protect all admin routes
router.use(authMiddleware, adminMiddleware);

// Admin dashboard statistics
router.get("/stats", async (req, res) => {
    try {
        const [
            totalStudents,
            totalListings,
            availableListings,
            reservedListings,
            soldListings,
        ] = await Promise.all([
            User.countDocuments({ role: "student" }),
            Product.countDocuments(),
            Product.countDocuments({ status: "Available" }),
            Product.countDocuments({ status: "Reserved" }),
            Product.countDocuments({ status: "Sold" }),
        ]);

        res.json({
            totalStudents,
            totalListings,
            availableListings,
            reservedListings,
            soldListings,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to load dashboard statistics.",
        });
    }
});

// View and search registered students
router.get("/students", async (req, res) => {
    try {
        const search = req.query.search?.trim();

        const filter = { role: "student" };

        if (search) {
            const escapedSearch = search.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.$or = [
                { name: { $regex: escapedSearch, $options: "i" } },
                { email: { $regex: escapedSearch, $options: "i" } },
            ];
        }

        const students = await User.find(filter)
            .select("-password -emailVerificationCodeHash")
            .sort({ createdAt: -1 });

        res.json(students);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to load students.",
        });
    }
});

// Suspend a student account
router.patch("/students/:id/suspend", async (req, res) => {
    try {
        const { id } = req.params;
        const reason = req.body.reason?.trim();

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid student ID.",
            });
        }

        if (!reason) {
            return res.status(400).json({
                message: "Please provide a suspension reason.",
            });
        }

        const student = await User.findOneAndUpdate(
            { _id: id, role: "student" },
            {
                isSuspended: true,
                suspensionReason: reason,
            },
            { new: true, runValidators: true }
        ).select("-password -emailVerificationCodeHash");

        if (!student) {
            return res.status(404).json({
                message: "Student account not found.",
            });
        }

        res.json({
            message: "Student account suspended successfully.",
            student,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to suspend student account.",
        });
    }
});

// Reactivate a suspended student account
router.patch("/students/:id/activate", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid student ID.",
            });
        }

        const student = await User.findOneAndUpdate(
            { _id: id, role: "student" },
            {
                isSuspended: false,
                suspensionReason: "",
            },
            { new: true }
        ).select("-password -emailVerificationCodeHash");

        if (!student) {
            return res.status(404).json({
                message: "Student account not found.",
            });
        }

        res.json({
            message: "Student account reactivated successfully.",
            student,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to reactivate student account.",
        });
    }
});

// Delete a student account and their marketplace listings
router.delete("/students/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid student ID.",
            });
        }

        const student = await User.findOne({
            _id: id,
            role: "student",
        });

        if (!student) {
            return res.status(404).json({
                message: "Student account not found.",
            });
        }

        await Product.deleteMany({ sellerId: student._id });
        await User.deleteOne({ _id: student._id });

        res.json({
            message: "Student account and their listings deleted successfully.",
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to delete student account.",
        });
    }
});

// View all marketplace listings

// View and search marketplace listings
router.get("/listings", async (req, res) => {
    try {
        const { search, status } = req.query;

        const filter = {};

        if (search?.trim()) {
            const escapedSearch = search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.$or = [
                { title: { $regex: escapedSearch, $options: "i" } },
                { seller: { $regex: escapedSearch, $options: "i" } },
            ];
        }

        if (status && ["Available", "Reserved", "Sold"].includes(status)) {
            filter.status = status;
        }

        const listings = await Product.find(filter)
            .populate("sellerId", "name email")
            .sort({ createdAt: -1 });

        res.json(listings);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to load marketplace listings.",
        });
    }
});

// Delete a marketplace listing
router.delete("/listings/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid listing ID.",
            });
        }

        const listing = await Product.findByIdAndDelete(id);

        if (!listing) {
            return res.status(404).json({
                message: "Listing not found.",
            });
        }

        res.json({
            message: "Listing deleted successfully.",
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to delete listing.",
        });
    }
});

// Download registered students PDF report
router.get("/reports/students", async (req, res) => {
    try {
        const students = await User.find({ role: "student" })
            .sort({ createdAt: -1 });

        const rows = students.map((student) => ({
            name: student.name,
            email: student.email,
            phone: student.phone || "N/A",
            location: student.location || "N/A",
            status: student.isSuspended ? "Suspended" : "Active",
            date: student.createdAt
                ? new Date(student.createdAt).toLocaleDateString()
                : "N/A",
        }));

        const doc = createPDF(
            res,
            "StarMarket-Students-Report.pdf",
            "Registered Students Report",
            `Total registered students: ${students.length}`
        );

        drawPDFTable(doc, [
            { label: "Student Name", key: "name", width: 145 },
            { label: "Email Address", key: "email", width: 190 },
            { label: "Phone", key: "phone", width: 90 },
            { label: "Location", key: "location", width: 105 },
            { label: "Account Status", key: "status", width: 95 },
            { label: "Registration Date", key: "date", width: 95 },
        ], rows);

        doc.end();
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to generate students report.",
        });
    }
});

// Download marketplace listings PDF report
router.get("/reports/listings", async (req, res) => {
    try {
        const listings = await Product.find({})
            .sort({ createdAt: -1 });

        const rows = listings.map((listing) => ({
            title: listing.title,
            category: listing.category,
            price: `KES ${Number(listing.price).toLocaleString()}`,
            seller: listing.seller,
            status: listing.status,
            date: listing.createdAt
                ? new Date(listing.createdAt).toLocaleDateString()
                : "N/A",
        }));

        const doc = createPDF(
            res,
            "StarMarket-Listings-Report.pdf",
            "Marketplace Listings Report",
            `Total marketplace listings: ${listings.length}`
        );

        drawPDFTable(doc, [
            { label: "Product", key: "title", width: 155 },
            { label: "Category", key: "category", width: 105 },
            { label: "Price", key: "price", width: 100 },
            { label: "Seller", key: "seller", width: 150 },
            { label: "Status", key: "status", width: 100 },
            { label: "Date Listed", key: "date", width: 115 },
        ], rows);

        doc.end();
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to generate listings report.",
        });
    }
});

// Download marketplace summary PDF report
router.get("/reports/summary", async (req, res) => {
    try {
        const [
            totalStudents,
            totalListings,
            availableListings,
            reservedListings,
            soldListings,
        ] = await Promise.all([
            User.countDocuments({ role: "student" }),
            Product.countDocuments(),
            Product.countDocuments({ status: "Available" }),
            Product.countDocuments({ status: "Reserved" }),
            Product.countDocuments({ status: "Sold" }),
        ]);

        const doc = createPDF(
            res,
            "StarMarket-Marketplace-Summary.pdf",
            "Marketplace Summary Report",
            `Generated on: ${new Date().toLocaleString()}`
        );

        const statistics = [
            ["Total Registered Students", totalStudents],
            ["Total Marketplace Listings", totalListings],
            ["Available Listings", availableListings],
            ["Reserved Listings", reservedListings],
            ["Sold Listings", soldListings],
        ];

        statistics.forEach(([label, value]) => {
            doc.fontSize(13)
                .fillColor("#222222")
                .text(`${label}: ${value}`, {
                    align: "center",
                });

            doc.moveDown(1);
        });

        doc.end();
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to generate marketplace summary.",
        });
    }
});


export default router;
