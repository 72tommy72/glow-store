import { BaseRepository } from "../../shared/baseRepository.js";
import { ContactMessage, type IContactMessage } from "./contact.model.js";

class ContactRepository extends BaseRepository<IContactMessage> {
    constructor() {
        super(ContactMessage);
    }

    findPage({ skip, limit }: { skip: number; limit: number }) {
        return this.find({}, { skip, limit, sort: { createdAt: -1 } });
    }
}

export const contactRepository = new ContactRepository();
