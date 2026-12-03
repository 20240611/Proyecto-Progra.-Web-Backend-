class RepositoryBase {
  constructor(model){
    this.model = model;
  }

  async findAll() {
    try {
        return await this.model.findAll();
    } catch (error) {
      console.log(error);
      return null;
    } 
  }

  async create(payload) {
    try {
        return await this.model.create(payload);
    } catch (error) {
      console.log(error);
      return null;
    } 
  }

  async findOne(id) {
    try {
        return await this.model.findOne({
          where: {
            id: id
          }
        });
    } catch (error) {
      console.log(error);
      return null;
    }
  }

  async update(payload, id) {
    try {
      return await this.model.update(payload, {
        where: { id: id}
      })
    } catch (error) {
      console.log(error);
      return null;
    }
  }

  async remove(id) {
    try {
      return await this.model.destroy({
        where: { id: id}
      })
    } catch (error) {
      console.log(error);
      return null;
    }
  }
}

export default RepositoryBase