'use client';

import { useCallback, useEffect, useState } from 'react';
import { getCourseWorkspaceData } from '@/lib/dataService';
import type { Course, Payment, Student } from '@/lib/types';
import { useAuth } from './AuthProvider';
import { useToast } from './ToastContext';

export function useCourseWorkspace(courseId: string) {
  const { user, authReady } = useAuth();
  const { showToast } = useToast();
  const uid = user?.uid;

  const [course, setCourse] = useState<Course | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const reload = useCallback(async () => {
    if (!uid || !courseId) return;
    setLoading(true);
    setNotFound(false);
    try {
      const data = await getCourseWorkspaceData(uid, courseId);
      if (!data.course) {
        setNotFound(true);
        setCourse(null);
        setStudents([]);
        setPayments([]);
      } else {
        setCourse(data.course);
        setStudents(data.students);
        setPayments(data.payments);
      }
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les données du cours.'
      );
    } finally {
      setLoading(false);
    }
  }, [uid, courseId, showToast]);

  useEffect(() => {
    if (!authReady || !uid || !courseId) return;
    let cancelled = false;
    getCourseWorkspaceData(uid, courseId)
      .then((data) => {
        if (cancelled) return;
        if (!data.course) {
          setNotFound(true);
          setCourse(null);
          setStudents([]);
          setPayments([]);
        } else {
          setNotFound(false);
          setCourse(data.course);
          setStudents(data.students);
          setPayments(data.payments);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        showToast(
          err instanceof Error
            ? err.message
            : 'Impossible de charger les données du cours.'
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, courseId, showToast]);

  return {
    course,
    setCourse,
    students,
    setStudents,
    payments,
    setPayments,
    loading,
    notFound,
    reload,
    uid,
  };
}
