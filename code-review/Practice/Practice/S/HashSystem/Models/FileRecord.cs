using System;

namespace HashSystem.Models
{
    /// <summary>
    /// Хранит информацию о файле: путь, хеш, алгоритм, размер и даты
    /// </summary>
    public class FileRecord
    {
        /// <summary>
        /// Полный путь к файлу
        /// </summary>
        public string FilePath { get; set; }

        /// <summary>
        /// Оригинальный хеш, полученный при регистрации
        /// </summary>
        public string OriginalHash { get; set; }

        /// <summary>
        /// Название алгоритма хеширования
        /// </summary>
        public string Algorithm { get; set; }

        /// <summary>
        /// Размер файла в байтах
        /// </summary>
        public long FileSize { get; set; }

        /// <summary>
        /// Дата и время регистрации файла
        /// </summary>
        public DateTime RegisteredAt { get; set; }

        /// <summary>
        /// Дата последней проверки целостности
        /// </summary>
        public DateTime? LastCheckedAt { get; set; }

        /// <summary>
        /// Конструктор, создаёт запись о файле
        /// </summary>
        /// <param name="filePath">Путь к файлу</param>
        /// <param name="originalHash">Оригинальный хеш</param>
        /// <param name="algorithm">Алгоритм хеширования</param>
        /// <param name="fileSize">Размер файла</param>
        public FileRecord(string filePath, string originalHash, string algorithm, long fileSize)
        {
            FilePath = filePath;
            OriginalHash = originalHash;
            Algorithm = algorithm;
            FileSize = fileSize;
            RegisteredAt = DateTime.Now;
        }

        /// <summary>
        /// Возвращает краткую строковую информацию о файле для вывода
        /// </summary>
        /// <returns>Строка вида: [путь] алгоритм: хеш(8 символов)... размер: N байт</returns>
        public override string ToString()
        {
            // Безопасное получение первых 8 символов хеша
            string hashPreview = string.IsNullOrEmpty(OriginalHash)
                ? "N/A"
                : OriginalHash.Length >= 8
                    ? OriginalHash.Substring(0, 8)
                    : OriginalHash;

            return $"[{FilePath}] {Algorithm}: {hashPreview}... размер: {FileSize} байт";
        }
    }
}