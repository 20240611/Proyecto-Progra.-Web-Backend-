import model from '../models/usuario.js'

const login = async ({ usuario, password }) => {
    const result = await model.findOne({
        where: { usuario: usuario, password: password}
    });
    return result;
}

const service = { login }

export default service;