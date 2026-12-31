import mongoose from "mongoose";

const userschema = new mongoose.Schema(
    {
        _id:{type:String,required:true},
        name:{type:String},
        email:{type:String},
        imageUrl:{type:String},
        enrolledCourses: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Course"
            }
        ],
    },
    {timestamps:true}
)

const user = mongoose.model("User",userschema);

export default user;
