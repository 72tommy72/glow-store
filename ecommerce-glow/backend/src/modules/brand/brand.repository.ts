import { BaseRepository } from "../../shared/baseRepository.js";
import { Brand, type IBrand } from "./brand.model.js";

class BrandRepository extends BaseRepository<IBrand> {
    constructor() {
        super(Brand);
    }

    findByName(name: string) {
        return this.findOne({ name });
    }

    findAll() {
        return this.find({}, { sort: { createdAt: -1 } });
    }

    /** Ids of the brands whose name matches any of these keyword patterns. */
    async findIdsMatchingName(patterns: RegExp[]): Promise<unknown[]> {
        if (!patterns.length) return [];
        const rows = await this.find(
            { $or: patterns.map((name) => ({ name })) } as never,
            { select: "_id" }
        );
        return rows.map((row) => row._id);
    }
}

export const brandRepository = new BrandRepository();
