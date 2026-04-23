using System;
using System.Collections.Generic;
using System.IO;
using HashSystem.Models;

namespace HashSystem.Services
{
    /// <summary>
    /// Следит за файлами: регистрируем, потом проверяем, не изменились ли
    /// </summary>
    public class FileIntegrityService
    {
        private List<FileRecord> _records = new List<FileRecord>();
        private readonly HashService _hashService;

        /// <summary>
        /// Конструктор, требует HashService для вычисления хешей
        /// </summary>
        /// <param name="hashService">Сервис хеширования</param>
        /// <exception cref="ArgumentNullException">Если hashService = null</exception>
        public FileIntegrityService(HashService hashService) =>
            _hashService = hashService ?? throw new ArgumentNullException(nameof(hashService));

        /// <summary>
        /// Регистрирует файл: читает его, вычисляет хеш и сохраняет запись
        /// </summary>
        /// <param name="filePath">Путь к файлу.</param>
        /// <param name="algorithm">Алгоритм хеширования</param>
        /// <returns>Созданная запись о файле</returns>
        /// <exception cref="FileNotFoundException">Если файл не существует</exception>
        public FileRecord RegisterFile(string filePath, string algorithm = "SHA256")
        {
            if (!File.Exists(filePath)) throw new FileNotFoundException("Файл не найден", filePath);

            var content = File.ReadAllBytes(filePath);
            string hash = ComputeFileHash(content, algorithm);

            var record = new FileRecord(filePath, hash, algorithm, new FileInfo(filePath).Length);
            _records.Add(record);
            return record;
        }

        /// <summary>
        /// Проверяет целостность файла, сравнивая текущий хеш с сохранённым
        /// </summary>
        /// <param name="filePath">Путь к файлу</param>
        /// <returns>True, если файл не изменился</returns>
        /// <exception cref="InvalidOperationException">Файл не зарегистрирован</exception>
        /// <exception cref="FileNotFoundException">Файл не найден</exception>
        /// <exception cref="DataMisalignedException">Хеши не совпадают — файл изменён</exception>
        public bool VerifyFile(string filePath)
        {
            var record = _records.Find(r => string.Equals(r.FilePath, filePath, StringComparison.OrdinalIgnoreCase));
            if (record == null) throw new InvalidOperationException($"Файл {filePath} не зарегистрирован");
            if (!File.Exists(filePath)) throw new FileNotFoundException("Файл не найден", filePath);

            string current = ComputeFileHash(File.ReadAllBytes(filePath), record.Algorithm);
            record.LastCheckedAt = DateTime.Now;

            if (!string.Equals(record.OriginalHash, current, StringComparison.OrdinalIgnoreCase))
                throw new DataMisalignedException($"Файл '{filePath}' изменён! Хеш не совпадает.");

            return true;
        }

        /// <summary>
        /// Вычисляет хеш для байтового массива
        /// </summary>
        /// <param name="content">Содержимое файла в виде байтов</param>
        /// <param name="algorithm">Алгоритм хеширования</param>
        /// <returns>Строка с хешем</returns>
        /// <exception cref="NotSupportedException">Алгоритм не поддерживается</exception>
        public string ComputeFileHash(byte[] content, string algorithm) => algorithm switch
        {
            "SHA256" => _hashService.ComputeSha256(Convert.ToBase64String(content)),
            "MD5" => _hashService.ComputeMd5(Convert.ToBase64String(content)),
            _ => throw new NotSupportedException()
        };

        /// <summary>
        /// Возвращает список файлов, которые были изменены
        /// </summary>
        /// <returns>Список записей изменённых файлов</returns>
        public List<FileRecord> GetTamperedFiles()
        {
            var tampered = new List<FileRecord>();
            foreach (var r in _records)
            {
                try
                {
                    if (!VerifyFile(r.FilePath)) tampered.Add(r);
                }
                catch (DataMisalignedException)
                {
                    tampered.Add(r);
                }
            }
            return tampered;
        }

        /// <summary>
        /// Возвращает все зарегистрированные файлы
        /// </summary>
        /// <returns>Список всех записей</returns>
        public List<FileRecord> GetAll() => _records;
    }
}