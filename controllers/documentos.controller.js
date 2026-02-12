import { db } from "../data/db.js";

export const getDocumentos = (req, res) => {
  res.json(db.documentos);
};
