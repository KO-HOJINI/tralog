// usePhotoActions.ts - 사진 액션 커스텀 훅
// PhotoGrid의 사진 업로드, 대표사진 설정, 삭제 로직 분리

import { useState, useRef, useEffect, useCallback } from "react";
import type { ChangeEvent } from "react";
import type { MapRecord } from "../../../../api/types";
import type { RegionPhotos } from "../../../../api/types";
import { getRegion, putCover } from "../../../../api/map";
import { deletePhoto, readAsDataURL, uploadPhoto } from "../../../../api/photos";
import { errorMessage } from "../../../../api/client";

export function usePhotoActions(regionName: string, onRefresh: () => void) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedFileName, setUploadedFileName] = useState("선택된 파일 없음"); // 선택한 파일명 표시용
  const [isUploading, setIsUploading] = useState(false); // 업로드 진행 중 여부
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null); // 갤러리에서 선택된 사진 인덱스

  // 선택한 지역의 사진 (내 일정 사진 + 일정 없이 올린 개인 사진)
  // 지도는 대표사진만 받으므로 전체 사진은 이 훅에서 지역별로 따로 로드
  const [photos, setPhotos] = useState<RegionPhotos["photos"]>([]);
  const [coverImage, setCoverImage] = useState<string>("");

  const fetchRegion = useCallback(async () => {
    try {
      const data = await getRegion(regionName);
      setPhotos(data.photos);
      setCoverImage(data.coverImage ?? "");
    } catch (error) {
      console.error("지역 사진 로드 에러:", error);
    }
  }, [regionName]);

  // 지역이 바뀌면 해당 지역 사진을 다시 로드
  useEffect(() => {
    fetchRegion();
  }, [fetchRegion]);

  // PhotoGrid가 쓰는 형태 (사진 주소 목록 + 대표사진)
  const currentRecord: MapRecord = {
    region: regionName,
    images: photos.map((p) => p.imageData),
    coverImage,
  };

  // 업로드/대표설정/삭제 후: 이 지역 갤러리 + 지도 대표사진을 함께 갱신
  const refreshAll = () => {
    fetchRegion();
    onRefresh();
  };

  // 나만의 지도 갤러리 업로드는 일정 없는 개인 사진 (본인만 보고 지울 수 있음)
  // 일정에 묶인 사진은 일정 편집 화면의 "사진 추가"로 올려 일행과 공유
  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedFileName(file.name);
    setIsUploading(true);
    try {
      const imageData = await readAsDataURL(file);
      await uploadPhoto({ region: regionName, imageData });
      setSelectedIndex(null);
      refreshAll();
    } catch (error) {
      alert(`업로드 실패: ${errorMessage(error)}`);
    } finally {
      setIsUploading(false);
      setUploadedFileName("선택된 파일 없음");
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // 선택한 사진을 해당 지역 대표 사진으로 설정
  const handleSetCover = async () => {
    if (selectedIndex === null) return;
    try {
      await putCover(regionName, photos[selectedIndex].imageData);
      alert(`${regionName}의 대표 사진이 지도로 반영되었습니다!`);
      setSelectedIndex(null);
      refreshAll();
    } catch (error) {
      alert(`대표 사진을 바꾸지 못했습니다: ${errorMessage(error)}`);
    }
  };

  // 선택한 사진 삭제 (읽기 일행은 일정 사진을 지울 수 없음)
  const handleDeletePhoto = async () => {
    if (selectedIndex === null) return;
    const photo = photos[selectedIndex];
    if (!photo.canDelete) {
      alert("이 사진은 일정 주인이나 편집 일행만 삭제할 수 있습니다.");
      return;
    }
    if (!window.confirm("선택한 사진을 삭제하시겠습니까?")) return;

    try {
      await deletePhoto(photo._id);
      setSelectedIndex(null);
      refreshAll();
    } catch (error) {
      alert(`삭제 실패: ${errorMessage(error)}`);
    }
  };

  return {
    fileInputRef,
    uploadedFileName,
    isUploading,
    selectedIndex,
    setSelectedIndex,
    currentRecord,
    handleFileChange,
    handleSetCover,
    handleDeletePhoto,
  };
}
