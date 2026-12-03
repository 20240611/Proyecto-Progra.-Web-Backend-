import RepositoryBase from '../repositories/RepositoryBase.js';
//import model from '../models/usuario.js'
const repository = new RepositoryBase(model);
//import service from '../services/usuarios.service.js'

const findAll = async (req,res) => {
  try {
      const resultado = await repository.findAll();
    return res.status(200).json(resultado);
  } catch(err) {
    console.log(err);
  } 

}

const findOne = async (req,res) => {
    const id = req.params.id;
    const resultado = await repository.findOne(id);
  return res.status(200).json(resultado);
}

const create = async (req,res) => {
    const payload = req.body;
    const resultado = await repository.create(payload);
  return res.status(200).json(resultado);
}

const update = async (req,res) => {
    const payload = req.body;
    const resultado = await repository.update(payload);
  return res.status(200).json(resultado);
}

const remove = async (req,res) => {
    const id = req.params.id;
    const resultado = await repository.remove(id);
  return res.status(200).json(resultado);
}

const login = async (req,res) => {
    const payload = req.body;
    const resultado = await service.login(payload);
  return resultado ? res.status(200).json(resultado): res.status(403).json(null);
}

const controller = { findAll, findOne, create, update, remove, login};

export default controller;