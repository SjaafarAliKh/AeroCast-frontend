import api from "./api";

// {Production Functions}

// Fetch all productions belonging to the current user
export async function getMyProductions() {
  const res = await api.get("/productions");
  return res.data;
}

// Create a new production with the provided data
export async function createProduction(data) {
  const res = await api.post("/productions", data);
  return res.data;
}

// Update an existing production by its ID with the provided data
export async function updateProduction(id, data) {
  const res = await api.put(`/productions/${id}`, data);
  return res.data;
}

// Delete a specific production by its ID
export async function deleteProduction(id) {
  const res = await api.delete(`/productions/${id}`);
  return res.data;
}


// {Camera / Source Functions}

// Fetch all camera sources linked to a specific production
export async function getSourcesByProduction(productionId) {
  const res = await api.get(`/productions/${productionId}/sources`);
  return res.data;
}

// Add a new camera source to a specific production
export async function addSource(productionId, sourceData) {
  const res = await api.post(`/productions/${productionId}/sources`, sourceData);
  return res.data;
}

// Update an existing camera source by its ID with the provided data
export async function updateSource(sourceId, data) {
  const res = await api.put(`/sources/${sourceId}`, data);
  return res.data;
}

// Delete a specific camera source by its ID
export async function deleteSource(sourceId) {
  const res = await api.delete(`/sources/${sourceId}`);
  return res.data;
}