import { BaseRepository } from "../../shared/baseRepository.js";
import { Category, type ICategory } from "./category.model.js";

class CategoryRepository extends BaseRepository<ICategory> {
    constructor() {
        super(Category);
    }

    findAllWithSubCategories() {
        return this.find({}, { populate: { path: "subCategory", select: "name" } });
    }

    /**
     * Ids of the categories whose name matches any of these keyword patterns.
     * A shopper searching "حقائب" means the category, not a product name.
     */
    async findIdsMatchingName(patterns: RegExp[]): Promise<unknown[]> {
        if (!patterns.length) return [];
        const rows = await this.find(
            { $or: patterns.map((name) => ({ name })) } as never,
            { select: "_id" }
        );
        return rows.map((row) => row._id);
    }
}

export const categoryRepository = new CategoryRepository();
