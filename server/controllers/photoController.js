const asyncHandler = require("express-async-handler");
const Photo = require("../models/photoModel");

//@desc 사진 업로드 (body: scheduleId, region, imageData)
//@route POST /api/photos
const createPhoto = asyncHandler(async (req, res) => {
  const photo = await Photo.create({
    schedule: req.schedule._id,
    uploader: req.user.id,
    region: req.body.region,
    imageData: req.body.imageData,
  });
  res.status(201).json(photo);
});

//@desc Delete photo
//@route DELETE /api/photos/:id
const deletePhoto = asyncHandler(async (req, res) => {
  await req.doc.deleteOne();
  res.status(200).json({ message: "사진을 삭제했습니다." });
});

module.exports = { createPhoto, deletePhoto };
