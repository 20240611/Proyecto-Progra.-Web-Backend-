class RepositoryBase {
  constructor(model) {
    this.model = model;
  }

  async findAll(options = {}) {
    return await this.model.findAll(options);
  }

  async findByPk(id, options = {}) {
    return await this.model.findByPk(id, options);
  }

  async findOne(id, options = {}) {
    return await this.model.findByPk(id, options);
  }

  async findOneBy(options = {}) {
    return await this.model.findOne(options);
  }

  async create(payload, options = {}) {
    return await this.model.create(payload, options);
  }

  async update(payload, id, options = {}) {
    return await this.model.update(payload, {
      ...options,
      where: {
        [this.model.primaryKeyAttribute]: id
      }
    });
  }

  async remove(id, options = {}) {
    return await this.model.destroy({
      ...options,
      where: {
        [this.model.primaryKeyAttribute]: id
      }
    });
  }

  async count(options = {}) {
    return await this.model.count(options);
  }

  async destroy(options = {}) {
    return await this.model.destroy(options);
  }

  async updateInstance(instance, payload, options = {}) {
    return await instance.update(payload, options);
  }

  async destroyInstance(instance, options = {}) {
    return await instance.destroy(options);
  }

  async updateWhere(payload, options = {}) {
    return await this.model.update(payload, options);
  }
}

export default RepositoryBase;