const healthRoutes = async (app) => {
    app.get("/health", async () => ({
        ok: true,
        service: "lem-workflow"
    }));
};
export default healthRoutes;
