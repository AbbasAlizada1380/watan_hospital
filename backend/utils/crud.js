import { Router } from "express";
import { Op } from "sequelize";
import { allow } from "../middleware/auth.js";

/**
 * Builds a REST router (list / get / create / update / delete) for a model.
 *
 * options:
 *  - read, write:     roles allowed to read / change (admin always allowed)
 *  - search:          columns searched with ?search=
 *  - filters:         columns that can be filtered exactly, e.g. ?status=paid
 *  - dateField:       column used for ?from=&to= ranges
 *  - include:         Sequelize include for list & get
 *  - detailInclude:   include used only for GET /:id (defaults to include)
 *  - order:           default order
 *  - fields:          writable columns (whitelist)
 *  - hooks:           { afterCreate(record, req, t), beforeDelete(record, req, t) }
 *  - readOnly:        only list / get routes
 */
export default function crudRouter(Model, opts = {}) {
  const router = Router();
  const {
    read = [],
    write = [],
    search = [],
    filters = [],
    dateField,
    include = [],
    detailInclude,
    order = [["id", "DESC"]],
    fields,
    hooks = {},
    readOnly = false,
  } = opts;

  const pick = (body) => {
    const data = {};
    const keys = fields || Object.keys(Model.getAttributes()).filter(
      (k) => !["id", "createdAt", "updatedAt"].includes(k)
    );
    for (const k of keys) {
      if (body[k] === undefined) continue;
      data[k] = body[k] === "" ? null : body[k];
    }
    return data;
  };

  router.get("/", allow(...read, ...write), async (req, res, next) => {
    try {
      const page = Math.max(parseInt(req.query.page) || 1, 1);
      const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 1000);
      const where = {};

      if (req.query.search && search.length) {
        const term = `%${req.query.search.trim()}%`;
        where[Op.or] = search.map((col) =>
          col.includes(".") ? { [`$${col}$`]: { [Op.like]: term } } : { [col]: { [Op.like]: term } }
        );
      }
      for (const f of filters) {
        const v = req.query[f];
        if (v === undefined || v === "") continue;
        where[f] = v === "true" ? true : v === "false" ? false : v;
      }
      if (dateField && (req.query.from || req.query.to)) {
        where[dateField] = {};
        if (req.query.from) where[dateField][Op.gte] = req.query.from;
        if (req.query.to) where[dateField][Op.lte] = req.query.to;
      }

      const { count, rows } = await Model.findAndCountAll({
        where,
        include,
        order,
        limit,
        offset: (page - 1) * limit,
        distinct: true,
        subQuery: false,
      });

      res.json({
        data: rows,
        pagination: { total: count, page, limit, pages: Math.max(Math.ceil(count / limit), 1) },
      });
    } catch (err) {
      next(err);
    }
  });

  router.get("/:id", allow(...read, ...write), async (req, res, next) => {
    try {
      const record = await Model.findByPk(req.params.id, { include: detailInclude || include });
      if (!record) return res.status(404).json({ message: "رکورد پیدا نشد." });
      res.json(record);
    } catch (err) {
      next(err);
    }
  });

  if (readOnly) return router;

  router.post("/", allow(...write), async (req, res, next) => {
    const t = await Model.sequelize.transaction();
    try {
      const record = await Model.create(pick(req.body), { transaction: t });
      if (hooks.afterCreate) await hooks.afterCreate(record, req, t);
      await t.commit();
      const fresh = await Model.findByPk(record.id, { include });
      res.status(201).json(fresh);
    } catch (err) {
      await t.rollback();
      next(err);
    }
  });

  const update = async (req, res, next) => {
    try {
      const record = await Model.findByPk(req.params.id);
      if (!record) return res.status(404).json({ message: "رکورد پیدا نشد." });
      await record.update(pick(req.body));
      const fresh = await Model.findByPk(record.id, { include });
      res.json(fresh);
    } catch (err) {
      next(err);
    }
  };
  router.put("/:id", allow(...write), update);
  router.patch("/:id", allow(...write), update);

  router.delete("/:id", allow(...write), async (req, res, next) => {
    const t = await Model.sequelize.transaction();
    try {
      const record = await Model.findByPk(req.params.id, { transaction: t });
      if (!record) {
        await t.rollback();
        return res.status(404).json({ message: "رکورد پیدا نشد." });
      }
      if (hooks.beforeDelete) await hooks.beforeDelete(record, req, t);
      await record.destroy({ transaction: t });
      await t.commit();
      res.json({ message: "با موفقیت حذف شد." });
    } catch (err) {
      await t.rollback();
      next(err);
    }
  });

  return router;
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
