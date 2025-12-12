//IMPORT REQUIRED MODULES
import express, { response } from "express";
import path from "path"; //to make available methods for path concatenation,etc.
import { MongoClient, ObjectId } from "mongodb"; //import the MongoClient class from mongodb driver

//Added for final assignment
import cors from "cors";
import { request } from "http";

import dotenv from "dotenv";
dotenv.config();


const user = process.env.Mongo_User;
const pass = process.env.Mongo_Pass;


//CONNECT TO THE DB
//my user is name test
const dbURL = `mongodb+srv://${user}:${pass}@cluster0.w6nos03.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

//The name of my database with the menuLinks is testdb
const db = new MongoClient(dbURL).db("testdb");


const __dirname = import.meta.dirname; //current apps root directory

const app = express(); //create express app
const port = process.env.PORT || "5222";

//set up templates in Express app

app.set("views",path.join(__dirname,"templates")) //mac users use a second views where templates is.
//"views" as template folder name (most reliable)
app.set("view engine", "pug") //sets app to use "pug" as default template engine

//setup static path
app.use(express.static(path.join(__dirname, "public")));

//Set up the express app to extend the URLencoded format and use JSON
app.use(express.urlencoded( {extended: true}));
app.use(express.json());



//Added below for final assignment
app.use(cors({
    //this means to accept request from any domain.
    origin: '*'
}));

//API ENDPOINTS
app.get("/api/products", async(request, response) => {
    //Here is the function that gets my products from the database
    const products = await getProducts(); 
    //converts it into json data
    response.json(products);
});

app.get("/api/services", async(request, response) => {
    const services = await getServices();
    response.json(services);
});

//ADMIN PATHS
app.get("/admin/menu", async (request, response) => {
    let links =  await getLinks();
    response.render("menu-list", {title: "Administer menu links", menu: links });
});

app.get("/admin/menu/add", async (request, response) => {
    let links =  await getLinks();
    response.render("menu-add", {title: "Add menu links", menu: links });
});

app.post("/admin/menu/add/submit", async (request, response) => {
    // console.log(request.body);
    let newLink = {
        weight: request.body.weight,
        path: request.body.path,
        name: request.body.name
    };
    await addLink(newLink);
    response.redirect("/admin/menu");
});

app.get("/admin/menu/delete",async (request, response) => {
    let id= request.query.linkId;
    // console.log(id);
    await deleteLink(id);
    response.redirect("/admin/menu")
}); 

// Product Routes

app.get("/admin/product/add", async (request, response) => {
    let products =  await getProduct();
    response.render("product", {title: "Product Admin Page", menu: links });
});

app.post("/admin/product/add/submit", async (request, response) => {
    // console.log(request.body);
    let newProduct = {
        productName: request.body.productName,
        productPrice: request.body.productPrice,
        productDesc: request.body.productDesc
    };
    await addProduct(newProduct);
    response.redirect("/admin/product");
});

app.get("/admin/product/delete",async (request, response) => {
    let id= request.query.productId;
    console.log(id);
    await deleteProduct(id);
    response.redirect("/admin/product")
}); 

app.get("/admin/product/edit", async (request, response) => { 
  if (request.query.productId) { 
    let productToEdit = await updateProduct(request.query.productId); 
    let products = await getProducts(); 
    response.render("product-edit", { title: "Edit product link", menu: products, editProduct: productToEdit }); 
    console.log(productToEdit)
} else { 
    response.redirect("/admin/products"); 
  }   
});

app.post("/admin/product/edit/submit", async (req, response) => {
    const productId = req.body.productId;
    const { productName, productPrice, productDesc } = req.body;

    await db.collection("productList").updateOne(
        { _id: new ObjectId(String(productId)) },
        { $set: { productName, productPrice, productDesc } }
    );

    response.redirect("/admin/product");
});

//Services Routes

app.get("/admin/service/add", async (request, response) => {
    let services =  await getServices();
    response.render("service", {title: "Service Admin Page", menu: links });
});

app.post("/admin/service/add/submit", async (request, response) => {
    let newService = {
        serviceName: request.body.serviceName,
        servicePrice: request.body.servicePrice,
    };
    await addService(newService);
    response.redirect("/admin/service");
});

app.get("/admin/service/delete",async (request, response) => {
    let id= request.query.serviceId;
    console.log(id);
    await deleteService(id);
    response.redirect("/admin/service")
}); 

app.get("/admin/service/edit", async (request, response) => { 
  if (request.query.serviceId) { 
    let serviceToEdit = await updateService(request.query.serviceId); 
    let services = await getServices(); 
    response.render("service-edit", { title: "Edit service link", menu: services, editService: serviceToEdit }); 
    console.log(serviceToEdit)
} else { 
    response.redirect("/admin/services"); 
  }   
});

app.post("/admin/service/edit/submit", async (req, response) => {
    const serviceId = req.body.serviceId;
    const { serviceName, servicePrice } = req.body;

    await db.collection("serviceList").updateOne(
        { _id: new ObjectId(String(serviceId)) },
        { $set: { serviceName, servicePrice } }
    );

    response.redirect("/admin/service");
});

//HOME PAGE
app.get("/", async (request,response) => {
    let links = await getLinks();
    // console.log(links);
    response.render("index", { title: "Home", menu: links });
});
//PRODUCT PAGE
app.get("/admin/product", async (request,response) => {
    let products = await getProducts();
    let links = await getLinks();
    response.render("product", {title: "Product", menu: links, products});
    // console.log(products)
});

//SERVICE Page
app.get("/admin/service", async (request,response) => {
    let services = await getServices();
    let links = await getLinks();
    response.render("service", {title: "Service", menu: links, services});
});


// this creates the link I see down in the terminal to see the test
app.listen(port, () => {
    console.log(`listening on http://localhost:${port}`);
});



//DB FUNCTIONS
async function getLinks( ) {
    let results = db.collection("menuLinks").find({});
    return await results.toArray(); //toArray() is an async function which converts a find cursor to an array of documents
}

async function addLink(link){
    let status = await db.collection("menuLinks").
    insertOne(link);
    console.log("Link added Successfully");
}

async function deleteLink(id) {
    let deleteQuery = { _id: new ObjectId(String(id)) } 
    let result = await db.collection("menuLinks").deleteOne
    (deleteQuery)
    if (result.deletedCount === 1)
        console.log("Link deleted successfully")
}

//product functions

async function getProducts( ) {
    let results = db.collection("productList").find({});
    return await results.toArray(); //toArray() is an async function which converts a find cursor to an array of documents
}

async function addProduct(product) {
    let status = await db.collection("productList").insertOne(product);
    console.log("You've added a new product!")
}

async function deleteProduct(productId) {
    let deleteQuery = { _id: new ObjectId(String(productId)) } 
    let result = await db.collection("productList").deleteOne
    (deleteQuery)
    if (result.deletedCount === 1)
        console.log("Product deleted successfully!")
}

async function updateProduct(productId) {
    const editProductId = { _id: new ObjectId(String(productId)) }; 
    const result = await db.collection("productList").findOne(editProductId); 
    return result;
}

//Service function

async function getServices( ) {
    let results = db.collection("serviceList").find({});
    return await results.toArray(); 
}

async function addService(service) {
    let status = await db.collection("serviceList").insertOne(service);
    console.log("You've added a new service!")
}

async function deleteService(serviceId) {
    let deleteQuery = { _id: new ObjectId(String(serviceId)) } 
    let result = await db.collection("serviceList").deleteOne
    (deleteQuery)
    if (result.deletedCount === 1)
        console.log("Service deleted successfully!")
}

async function updateService(serviceId) {
    const editServiceId = { _id: new ObjectId(String(serviceId)) }; 
    const result = await db.collection("serviceList").findOne(editServiceId); 
    return result;
}