// controllers/framePricingController.js - ENHANCED VERSION
import pool from '../config/db.js';

export async function getFramePricing(req, res) {
    try {
        const [stylesResult, sizesResult] = await Promise.all([
            pool.query('SELECT * FROM frame_styles WHERE is_active = true ORDER BY sort_order, name'),
            pool.query('SELECT * FROM frame_sizes WHERE is_active = true ORDER BY sort_order, name')
        ]);

        const framePricing = {
            styles: stylesResult.rows,
            sizes: sizesResult.rows,
            lastUpdated: new Date().toISOString()
        };

        console.log('📊 Frame pricing loaded:', {
            styles: framePricing.styles.length,
            sizes: framePricing.sizes.length
        });

        res.json(framePricing);
    } catch (error) {
        console.error('❌ Error fetching frame pricing:', error);

        // Enhanced default pricing as fallback
        const defaultPricing = {
            styles: [
                { id: "none", name: "No Frame", price: 0, description: "Print only, no frame included" },
                { id: "black", name: "Black Frame", price: 50, description: "Classic black wooden frame" },
                { id: "white", name: "White Frame", price: 50, description: "Modern white wooden frame" },
                { id: "wood", name: "Wood Frame", price: 75, description: "Natural wood finish frame" },
                { id: "metal", name: "Metal Frame", price: 100, description: "Sleek metal frame" }
            ],
            sizes: [
                { id: "30x40", name: "30×40 cm", price: 0, dimensions: "30x40cm" },
                { id: "40x50", name: "40×50 cm", price: 25, dimensions: "40x50cm" },
                { id: "50x70", name: "50×70 cm", price: 50, dimensions: "50x70cm" },
                { id: "70x100", name: "70×100 cm", price: 100, dimensions: "70x100cm" }
            ],
            lastUpdated: new Date().toISOString(),
            isFallback: true
        };

        res.json(defaultPricing);
    }
}

export async function updateFramePricing(req, res) {
    const client = await pool.connect();
    try {
        const { styles, sizes } = req.body;

        console.log('💾 Saving frame pricing:', {
            stylesCount: styles?.length,
            sizesCount: sizes?.length
        });

        await client.query('BEGIN');

        // Update frame styles
        for (const style of styles) {
            await client.query(
                `INSERT INTO frame_styles (id, name, price, description, sort_order, updated_at)
                 VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
                 ON CONFLICT (id)
                 DO UPDATE SET
                    name = $2,
                    price = $3,
                    description = $4,
                    sort_order = $5,
                    updated_at = CURRENT_TIMESTAMP`,
                [style.id, style.name, style.price, style.description || '', style.sort_order || 0]
            );
        }

        // Update frame sizes
        for (const size of sizes) {
            await client.query(
                `INSERT INTO frame_sizes (id, name, price, dimensions, description, sort_order, updated_at)
                 VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
                 ON CONFLICT (id)
                 DO UPDATE SET
                    name = $2,
                    price = $3,
                    dimensions = $4,
                    description = $5,
                    sort_order = $6,
                    updated_at = CURRENT_TIMESTAMP`,
                [size.id, size.name, size.price, size.dimensions || '', size.description || '', size.sort_order || 0]
            );
        }

        await client.query('COMMIT');

        console.log('✅ Frame pricing saved successfully');

        res.json({
            success: true,
            message: 'Frame pricing saved successfully!',
            stylesCount: styles.length,
            sizesCount: sizes.length,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Error updating frame pricing:', error);
        res.status(500).json({
            success: false,
            message: 'Error saving frame pricing: ' + error.message
        });
    } finally {
        client.release();
    }
}

// New function to get frame pricing for public use (simplified)
export async function getPublicFramePricing(req, res) {
    try {
        const [stylesResult, sizesResult] = await Promise.all([
            pool.query(`
                SELECT id, name, price, description
                FROM frame_styles
                WHERE is_active = true
                ORDER BY sort_order, name
            `),
            pool.query(`
                SELECT id, name, price, dimensions
                FROM frame_sizes
                WHERE is_active = true
                ORDER BY sort_order, name
            `)
        ]);

        res.json({
            success: true,
            styles: stylesResult.rows,
            sizes: sizesResult.rows
        });
    } catch (error) {
        console.error('Error fetching public frame pricing:', error);
        res.status(500).json({
            success: false,
            message: 'Error loading frame options'
        });
    }
}